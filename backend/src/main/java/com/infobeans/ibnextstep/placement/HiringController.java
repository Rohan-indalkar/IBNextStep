package com.infobeans.ibnextstep.placement;

import com.infobeans.ibnextstep.audit.AuditLogService;
import com.infobeans.ibnextstep.common.ApiResponse;
import com.infobeans.ibnextstep.common.exception.*;
import com.infobeans.ibnextstep.common.util.FileStorageService;
import com.infobeans.ibnextstep.notification.NotificationService;
import com.infobeans.ibnextstep.user.*;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api/hiring")
@RequiredArgsConstructor
@Transactional(readOnly=true)
public class HiringController {
    private final UserRepository users;
    private final PlacementApplicationRepository applications;
    private final FileStorageService files;
    private final JdbcTemplate db;
    private final AuditLogService audit;
    private final NotificationService notifications;

    private User actor(Authentication auth) {
        return users.findByEmail(auth.getName()).orElseThrow(() -> new AccessDeniedException("Unknown account"));
    }

    @GetMapping("/metrics")
    @PreAuthorize("hasAnyRole('HR','ADMIN')")
    public ApiResponse<?> metrics() {
        return ApiResponse.success(db.queryForMap("""
            select count(*) applications,count(shortlisted_at) shortlisted,
                count(case when status='SELECTED' then 1 end) selected,
                count(offered_at) offered,count(case when offer_response='ACCEPTED' then 1 end) accepted,
                count(case when offer_response='DECLINED' then 1 end) declined,count(joined_at) joined,
                round(100*count(case when status='SELECTED' then 1 end)/nullif(count(*),0),1) conversion,
                round(100*count(joined_at)/nullif(count(offered_at),0),1) offerToJoin
            from placement_applications
            """));
    }

    public record Slot(String id,String studentName,String placementTitle,String companyName,int roundNumber,
                       String roundType,Instant scheduledAt,Integer durationMinutes,String venue,String meetingLink) {}

    @GetMapping("/interviews")
    @PreAuthorize("hasRole('HR')")
    public ApiResponse<?> day(@RequestParam Instant from,@RequestParam Instant to) {
        if(!to.isAfter(from) || to.isAfter(from.plus(Duration.ofHours(26))))
            throw new BadRequestException("Select a single calendar date");
        List<Slot> slots = new ArrayList<>();
        try(var scheduled = applications.streamByStatus(PlacementApplicationStatus.INTERVIEW_SCHEDULED)) {
            scheduled.forEach(a -> {
                if(a.getRounds()==null) return;
                for(var r:a.getRounds()) {
                    Instant at=r.getScheduledAt();
                    if ((r.getStatus()!=InterviewRoundStatus.SCHEDULED && r.getStatus()!=InterviewRoundStatus.RESCHEDULED) || at==null || at.isBefore(from) || !at.isBefore(to)) continue;
                    slots.add(new Slot(a.getId(),a.getStudentName(),a.getPlacementTitle(),a.getCompanyName(),
                            r.getRoundNumber(),r.getRoundType(),at,r.getDurationMinutes(),r.getVenue(),r.getMeetingLink()));
                }
            });
        }
        slots.sort(Comparator.comparing(Slot::scheduledAt));
        return ApiResponse.success(slots);
    }

    @GetMapping("/outcomes")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    public ApiResponse<?> outcomes(@RequestParam(defaultValue="0") int page,
            @RequestParam(defaultValue="outcomes") String view,@RequestParam(defaultValue="") String item) {
        return ApiResponse.success(db.query("""
            select id,student_name studentName,company_name companyName,placement_title placementTitle,
                selected_at selectedAt,offered_at offeredAt,joined_at joinedAt,offer_response offerResponse,
                responded_at respondedAt,(offer_file is not null) letterAvailable
            from placement_applications where status='SELECTED'
                and (?='' or id=?) and (?<>'joining' or (offered_at is not null and coalesce(offer_response,'')<>'DECLINED'))
            order by selected_at desc,id limit 31 offset ?
            """, (rs, row) -> {
                var data = new java.util.LinkedHashMap<String, Object>();
                for (String key : List.of("id", "studentName", "companyName", "placementTitle", "offerResponse"))
                    data.put(key, rs.getString(key));
                // Preserve the instant across a browser round trip when HR confirms joining.
                for (String key : List.of("selectedAt", "offeredAt", "joinedAt", "respondedAt")) {
                    var value = rs.getTimestamp(key, java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC")));
                    data.put(key, value == null ? null : value.toInstant());
                }
                data.put("letterAvailable", rs.getBoolean("letterAvailable"));
                return data;
            },item,item,view, Math.max(0L,page*30L)));
    }

    private PlacementApplication lock(String id) {
        return applications.lockForOutcome(id).orElseThrow(() -> new ResourceNotFoundException("Application not found"));
    }

    @PostMapping("/{id}/letter")
    @PreAuthorize("hasAnyRole('ADMIN','HR')")
    @Transactional
    public ApiResponse<?> letter(@PathVariable String id,@RequestParam MultipartFile file, Authentication auth) throws IOException {
        var a=lock(id);
        if(a.getStatus()!=PlacementApplicationStatus.SELECTED || a.getOfferFile()!=null || a.getRespondedAt()!=null || a.getJoinedAt()!=null)
            throw new BadRequestException("Select an applicant with no existing letter, response or joining");
        if (file.isEmpty() || file.getSize()>5*1024*1024 || Objects.toString(file.getOriginalFilename(),"").length()>160)
            throw new BadRequestException("Choose a PDF of up to 5 MB with a short filename");
        try(var in=file.getInputStream()){
            if(!Arrays.equals(in.readNBytes(5),new byte[]{'%', 'P','D','F','-'})) throw new BadRequestException("Choose a PDF letter");
        }
        var who=actor(auth);
        a.setOfferFile(files.store(file,"offers"));
        if (a.getOfferedAt()==null) a.setOfferedAt(Instant.now());
        a.setOutcomeRecordedBy(who.getId());
        audit.log(who.getId(),who.getEmail(),who.getRole().name(),"OFFER_LETTER_RELEASED","Application "+id,null);
        notifications.sendToUser(a.getStudentId(),"Offer letter available",a.getPlacementTitle()+" at "+a.getCompanyName(),
                who.getRole().name(),"applications?item="+id);
        return ApiResponse.success("Letter released");
    }

    @GetMapping("/{id}/letter")
    @PreAuthorize("hasAnyRole('STUDENT','ADMIN','HR')")
    public ResponseEntity<Resource> download(@PathVariable String id,Authentication auth) {
        var a=applications.findById(id).orElseThrow(() -> new ResourceNotFoundException("Letter unavailable"));
        User who=actor(auth);
        if (a.getOfferFile()==null || (who.getRole()==Role.STUDENT && !who.getId().equals(a.getStudentId())))
            throw new ResourceNotFoundException("Letter unavailable");
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=offer-letter.pdf")
                .contentType(MediaType.APPLICATION_PDF).body(files.loadAsResource(a.getOfferFile()));
    }

    public enum Decision { ACCEPTED, DECLINED }

    @PostMapping("/{id}/response")
    @PreAuthorize("hasRole('STUDENT')")
    @Transactional
    public ApiResponse<?> respond(@PathVariable String id,@RequestParam Decision decision,Authentication auth) {
        var a=lock(id);
        var student=actor(auth);
        if(!student.getId().equals(a.getStudentId())) throw new AccessDeniedException("Not your application");
        if(a.getStatus()!=PlacementApplicationStatus.SELECTED || a.getOfferedAt()==null || a.getJoinedAt()!=null || a.getRespondedAt()!=null)
            throw new BadRequestException("No open offer for this application");
        a.setOfferResponse(decision.name());
        a.setRespondedAt(Instant.now());
        audit.log(student.getId(),student.getEmail(),"STUDENT","OFFER_"+decision,"Application "+id,null);
        if (a.getOutcomeRecordedBy()!=null) users.findById(a.getOutcomeRecordedBy()).ifPresent(recipient ->
                notifications.sendToUser(recipient.getId(),"Offer "+decision.name().toLowerCase(Locale.ROOT),
                        a.getStudentName()+" · "+a.getPlacementTitle(),"STUDENT",
                        (recipient.getRole()==Role.ADMIN ? "outcomes" : "offers")+"?item="+id));
        return ApiResponse.success("Response recorded");
    }
}
