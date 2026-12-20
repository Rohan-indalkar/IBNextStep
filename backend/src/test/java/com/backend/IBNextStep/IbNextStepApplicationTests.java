package com.backend.IBNextStep;

import com.infobeans.ibnextstep.readiness.ReadinessController;
import com.infobeans.ibnextstep.user.*;
import com.infobeans.ibnextstep.assignment.dto.*;
import com.infobeans.ibnextstep.material.PublishOption;
import com.infobeans.ibnextstep.codingassessment.dto.CreateAssessmentRequest;
import com.infobeans.ibnextstep.codingassessment.dto.CreateQuestionRequest;
import com.infobeans.ibnextstep.codingassessment.dto.SaveDraftRequest;
import com.infobeans.ibnextstep.codingassessment.ProgrammingLanguage;
import com.infobeans.ibnextstep.codingassessment.CodingDifficulty;
import com.infobeans.ibnextstep.quiz.*;
import com.infobeans.ibnextstep.batch.*;
import com.infobeans.ibnextstep.placement.*;
import com.infobeans.ibnextstep.mockinterview.InterviewType;
import com.infobeans.ibnextstep.mockinterview.dto.CreateMockInterviewRequest;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import java.time.Instant;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import static org.assertj.core.api.Assertions.*;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

@org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc(printOnlyOnFailure=false,print=org.springframework.boot.test.autoconfigure.web.servlet.MockMvcPrint.NONE)
@SpringBootTest(properties="app.storage.upload-dir=target/test-uploads", classes = com.infobeans.ibnextstep.IbNextStepApplication.class)
@EnabledIfEnvironmentVariable(named = "MYSQL_URL", matches = ".*/ib_test([?].*)?")
class IbNextStepApplicationTests {
    @Autowired com.infobeans.ibnextstep.common.util.DatabaseUploads uploads;

    @Test @Transactional
    void persistentUploadRoundTrip() throws Exception {
        byte[] bytes = new byte[1048593];
        new java.util.Random(9).nextBytes(bytes);
        var file = new org.springframework.mock.web.MockMultipartFile("file", "sample.pdf", "application/pdf", bytes);
        var service = new com.infobeans.ibnextstep.common.util.FileStorageService("target/test-uploads", true, uploads);
        String path = service.store(file, "resumes");
        assertThat(path).startsWith("db/resumes/");
        var fresh = new com.infobeans.ibnextstep.common.util.FileStorageService("target/other-dir", false, uploads);
        var resource = fresh.loadAsResource(path);
        assertThat(resource.contentLength()).isEqualTo(bytes.length);
        assertThat(resource.getContentAsByteArray()).isEqualTo(bytes);
        fresh.delete(path);
        assertThatThrownBy(() -> fresh.loadAsResource(path)).isInstanceOf(
                com.infobeans.ibnextstep.common.exception.BadRequestException.class);
    }

    @Autowired ReadinessController api;
    @Autowired com.infobeans.ibnextstep.placement.HiringController hiring;
    @Autowired UserRepository users;
    @Autowired BatchRepository batches;
    @Autowired PlacementApplicationRepository applications;
    @Autowired jakarta.persistence.EntityManager em;

    @Test
    @Transactional
    @WithMockUser(username="admin@example.test", roles="ADMIN")
    void readinessLifecycle() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        users.save(User.builder().email(auth.getName()).role(Role.ADMIN).build());
        String sid = users.save(User.builder().role(Role.STUDENT).email("s@example.test")
                .firstName("Test").lastName("Student").build()).getId();
        String bid = batches.save(Batch.builder().name("Training").studentIds(List.of(sid)).build()).getId();
        var app = applications.save(PlacementApplication.builder().studentId(sid)
                .status(PlacementApplicationStatus.SELECTED).build());
        em.flush();
        em.clear();
        assertThat(batches.findByStudentIdsContaining(sid)).hasSize(1);
        var now = Instant.now().minusSeconds(1);
        api.admission(sid,new ReadinessController.Admission(now));
        api.review(new ReadinessController.Review(sid,bid,5,4,3,4,"Practice listening"),auth);
        assertThat(api.english(sid,bid,auth).getData().toString()).contains("80");
        assertThat(api.compare().getData().toString()).contains("Training", "enrolled=1", "englishReviewed=1", "englishPercent=80");
        assertThatThrownBy(() -> api.outcome(app.getId(),new ReadinessController.Outcome(now,now.minusSeconds(1)),auth))
                .isInstanceOf(com.infobeans.ibnextstep.common.exception.BadRequestException.class);
        api.outcome(app.getId(),new ReadinessController.Outcome(now,now),auth);
        em.flush();
        assertThat(coach.insights().getData().source()).isEqualTo("RULES");
        assertThat(api.placements().getData().toString()).contains("confirmedJoins=1");
        var cert = (java.util.Map<?,?>)api.issue(new ReadinessController.Completion(sid,bid,true),auth).getData();
        assertThat(cert.get("status").toString()).isEqualTo("VALID");
        assertThat(api.revoke(cert.get("code").toString(),auth).getData().toString()).contains("REVOKED");
        assertThat(api.timeline(sid,auth).getData().toString()).contains("ADMITTED","OFFERED","JOINED","ENGLISH_REVIEW");
    }

    @Test
    @WithMockUser(roles="STUDENT")
    void studentsCannotIssueCredentials() {
        assertThatThrownBy(() -> hiring.outcomes(0, "offers", ""))
                .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
        assertThatThrownBy(() -> api.issue(new ReadinessController.Completion("student","batch",true),null))
                .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
    }
    @Autowired com.infobeans.ibnextstep.readiness.CoachingController coach;
    @Autowired PlacementRepository placements;
    @Autowired com.infobeans.ibnextstep.assignment.AssignmentRepository assignments;
    @Autowired com.infobeans.ibnextstep.quiz.QuestionBankRepository questions;
    @Autowired com.infobeans.ibnextstep.auth.AuthService login;
    @Autowired org.springframework.security.crypto.password.PasswordEncoder encoder;
    @org.springframework.test.context.bean.override.mockito.MockitoBean
    com.infobeans.ibnextstep.common.util.EmailService mail;
    @org.springframework.test.context.bean.override.mockito.MockitoBean
    com.infobeans.ibnextstep.quiz.ai.GeminiClient gemini;

    @Test @Transactional
    void allEntityMappingsRoundTrip() throws Exception {
        var types = em.getMetamodel().getEntities();
        assertThat(types).hasSizeGreaterThanOrEqualTo(32);
        for (var type : types) {
            var model = type.getJavaType();
            Object item = model.getDeclaredConstructor().newInstance();
            em.persist(item);
            em.flush();
            var id = em.getEntityManagerFactory().getPersistenceUnitUtil().getIdentifier(item);
            em.clear();
            assertThat((Object)em.find(model,id)).as(model.getName()).isNotNull();
        }
    }

    @Test @Transactional
    void loginAndVerifyOnce() {
        var request = new com.infobeans.ibnextstep.auth.dto.LoginRequest();
        request.setEmail("login@example.test");
        request.setPassword("temporary-test-only");
        var user = users.save(User.builder().email(request.getEmail()).password(encoder.encode(request.getPassword()))
                .role(Role.STUDENT).status(UserStatus.ACTIVE).twoFactorEnabled(true).build());
        login.login(request);
        em.flush();
        em.clear();
        var verify = new com.infobeans.ibnextstep.auth.dto.VerifyOtpRequest();
        verify.setEmail(request.getEmail());
        verify.setOtp(users.findById(user.getId()).orElseThrow().getOtpCode());
        assertThat(login.verifyLoginOtp(verify).getToken()).isNotBlank();
        assertThatThrownBy(() -> login.verifyLoginOtp(verify)).isInstanceOf(RuntimeException.class);
    }

    @Test @Transactional
    void nestedJsonSearchAndPaging() {
        var page = org.springframework.data.domain.PageRequest.of(0,10);
        assignments.save(com.infobeans.ibnextstep.assignment.Assignment.builder()
                .title("SQL Practice").batchIds(List.of("alpha")).build());
        questions.save(com.infobeans.ibnextstep.quiz.QuestionBankItem.builder().tags(List.of("sql"))
                .question(com.infobeans.ibnextstep.quiz.Question.builder()
                        .difficulty(com.infobeans.ibnextstep.quiz.Difficulty.EASY).build()).build());
        em.flush();
        em.clear();
        assertThat(assignments.search(com.infobeans.ibnextstep.assignment.AssignmentSearchCriteria.builder()
                .batchId("alpha").search("sql").build(), page).getTotalElements()).isEqualTo(1);
        assertThat(questions.findByTag("sql",page).getTotalElements()).isEqualTo(1);
        assertThat(questions.findByQuestion_Difficulty(com.infobeans.ibnextstep.quiz.Difficulty.EASY,page)
                .getTotalElements()).isEqualTo(1);
    }

    @Test @Transactional
    @WithMockUser(username="student@example.test",roles="STUDENT")
    void coachingRespectsPublishedDrivesAndEligibility() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        users.save(User.builder().email(auth.getName()).role(Role.STUDENT).build());
        var drive = placements.save(Placement.builder().type(PlacementType.CAMPUS).status(PlacementStatus.DRAFT)
                .eligibility(Placement.EligibilityCriteria.builder().minQuizPercentage(75.0).build()).build());
        assertThatThrownBy(() -> coach.practice(drive.getId(),auth))
                .isInstanceOf(com.infobeans.ibnextstep.common.exception.ResourceNotFoundException.class);
        drive.setStatus(PlacementStatus.PUBLISHED);
        em.flush();
        em.clear();
        var plan = coach.practice(drive.getId(),auth).getData();
        assertThat(plan.eligible()).isFalse();
        assertThat(plan.advice().source()).isEqualTo("RULES");
        org.mockito.Mockito.when(gemini.configured()).thenReturn(true);
        org.mockito.Mockito.when(gemini.generate(org.mockito.ArgumentMatchers.contains("Quiz Score"))).thenReturn("Practice SQL");
        var advised = coach.practice(drive.getId(),auth).getData();
        assertThat(advised.advice().source()).isEqualTo("GEMINI");
        assertThat(advised.applyEnabled()).isFalse();
        assertThatThrownBy(() -> coach.insights()).isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
    }
    @Autowired org.springframework.test.web.servlet.MockMvc mvc;
    @Autowired com.infobeans.ibnextstep.security.JwtUtil jwt;

    @Test @Transactional
    void roleDashboardsAndLists() throws Exception {
        var routes = java.util.Map.of(
                Role.ADMIN,"users audit-logs departments evaluation-rubrics reports/summary dashboard/stats courses courses/skills batches placements/analytics",
                Role.HR,"companies applications placements dashboard/placements",
                Role.TRAINER,"assignments assessments courses batches/mine batches/stats mock-interviews study-materials quizzes resumes",
                Role.STUDENT,"assignments assessments study-materials quizzes results placements placements/applications dashboard/placements evaluations");
        var errors = new java.util.ArrayList<String>();
        for (var entry : routes.entrySet()) {
            Role role = entry.getKey();
            String email = role.name().toLowerCase(java.util.Locale.ROOT)+"@example.test";
            users.saveAndFlush(User.builder().email(email).firstName("Test").lastName(role.name())
                    .role(role).status(UserStatus.ACTIVE).password("unused")
                    .trainerType(role == Role.TRAINER ? TrainerType.TECHNICAL : null).build());
            String token = jwt.generateToken(email, java.util.Map.of("role",role.name()));
            for (String suffix : entry.getValue().split(" ")) {
                String path = "/api/"+role.name().toLowerCase(java.util.Locale.ROOT)+"/"+suffix;
                var response = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(path)
                        .header("Authorization","Bearer "+token)).andReturn().getResponse();
                if (response.getStatus()!=200) errors.add(path+" "+response.getStatus());
            }
        }
        assertThat(errors).isEmpty();
    }
    @Autowired com.infobeans.ibnextstep.attendance.AttendanceService attendance;
    @Autowired PlacementApplicationService pipeline;

    @Test @Transactional
    void attendanceFromTrainerToStudent() throws Exception {
        var student = users.save(User.builder().role(Role.STUDENT).status(UserStatus.ACTIVE)
                .email("attend@example.test").password("unused").build());
        var trainer = users.save(User.builder().role(Role.TRAINER).email("trainer@example.test").build());
        var batch = batches.save(Batch.builder().name("Training").technicalTrainerId(trainer.getId())
                .studentIds(List.of(student.getId())).build());
        var today = java.time.LocalDate.now();
        var entry = com.infobeans.ibnextstep.attendance.dto.StudentAttendanceEntry.builder()
                .studentId(student.getId()).status(com.infobeans.ibnextstep.attendance.AttendanceStatus.PRESENT).build();
        attendance.markAttendance(trainer.getEmail(),com.infobeans.ibnextstep.attendance.dto.MarkAttendanceRequest.builder()
                .batchId(batch.getId()).date(today).entries(List.of(entry)).build());
        em.flush();
        em.clear();
        String token = jwt.generateToken(student.getEmail(),java.util.Map.of("role","STUDENT"));
        String base = "/api/student/attendance/";
        String month = "monthly?year="+today.getYear()+"&month="+today.getMonthValue();
        for (String path : List.of("records?from="+today+"&to="+today,month,month.replace("monthly","monthly/export"))) {
            var response = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(base+path)
                    .header("Authorization","Bearer "+token)).andReturn().getResponse();
            assertThat(response.getStatus()).isEqualTo(200);
            if (path.contains("export")) assertThat(response.getContentAsByteArray()).startsWith((byte)80,(byte)75);
            else assertThat(response.getContentAsString()).contains("PRESENT");
        }
    }

    @Test @Transactional
    @WithMockUser(username="recruiter@example.test",roles="HR")
    void applicationThroughJoining() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        var student = users.save(User.builder().firstName("Test").lastName("Applicant")
                .role(Role.STUDENT).email("applicant@example.test").build());
        var hr = users.save(User.builder().role(Role.HR).email(auth.getName()).build());
        var job = placements.save(Placement.builder().type(PlacementType.CAMPUS).companyName("Example")
                .title("Developer").status(PlacementStatus.PUBLISHED).build());
        String id = pipeline.apply(student,job.getId()).getId();
        assertThatThrownBy(() -> pipeline.apply(student,job.getId()))
                .isInstanceOf(com.infobeans.ibnextstep.common.exception.BadRequestException.class);
        pipeline.shortlist(hr,id);
        pipeline.selectCandidate(hr,id);
        var offer = Instant.now();
        api.outcome(id,new ReadinessController.Outcome(offer,null),auth);
        em.flush();
        em.clear();
        assertThat(pipeline.getOne(id).getJoinedAt()).isNull();
        var outcomes = (java.util.List<?>) hiring.outcomes(0, "joining", id).getData();
        assertThat(outcomes).hasSize(1);
        var outcome = (java.util.Map<?, ?>) outcomes.get(0);
        assertThat(outcome.get("letterAvailable")).isEqualTo(false);
        var offeredAt = (Instant) outcome.get("offeredAt");
        assertThat(offeredAt.toEpochMilli()).isEqualTo(pipeline.getOne(id).getOfferedAt().toEpochMilli());
        api.outcome(id,new ReadinessController.Outcome(offeredAt,Instant.now()),auth);
        em.flush();
        em.clear();
        assertThat(pipeline.getOne(id).getJoinedAt()).isNotNull();
        org.mockito.Mockito.when(gemini.configured()).thenReturn(true);
        org.mockito.Mockito.when(gemini.generate(org.mockito.ArgumentMatchers.contains("Confirmed joins: 1")))
                .thenReturn("Review next week's start dates.");
        assertThat(coach.insights().getData().source()).isEqualTo("GEMINI");
    }
    @Autowired com.infobeans.ibnextstep.quiz.QuizRepository quizzes;
    @Autowired com.infobeans.ibnextstep.quiz.StudentQuizService studentQuizzes;

    @Test @Transactional
    void quizInstructionsAttemptAndGrade() throws Exception {
        var student = users.save(User.builder().role(Role.STUDENT).status(UserStatus.ACTIVE)
                .email("quiz@example.test").password("unused").build());
        var b = batches.save(Batch.builder().studentIds(List.of(student.getId())).build());
        var question = Question.builder().questionText("2 + 2").type(QuestionType.MCQ)
                .options(List.of("3","4")).marks(2).correctAnswer("4").build();
        var item = questions.save(QuestionBankItem.builder().question(question).build());
        var quiz = quizzes.save(Quiz.builder().title("Addition").durationMinutes(30).batchId(b.getId())
                .status(QuizStatus.DRAFT).passingPercentage(60).questionCount(1)
                .questions(List.of(Quiz.QuizQuestionEntry.builder().question(question)
                    .questionBankId(item.getId()).build())).build());
        String email = student.getEmail();
        assertThatThrownBy(() -> studentQuizzes.getInstructions(email,quiz.getId()))
                .isInstanceOf(com.infobeans.ibnextstep.common.exception.ResourceNotFoundException.class);
        quiz.setStatus(QuizStatus.PUBLISHED);
        em.flush();
        em.clear();
        var token = jwt.generateToken(email,java.util.Map.of("role","STUDENT"));
        for (String path : List.of("/api/student/quizzes","/api/student/quizzes/"+quiz.getId())) {
            var response = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(path)
                    .header("Authorization","Bearer "+token)).andReturn().getResponse();
            assertThat(response.getContentAsString()).contains("Addition").doesNotContain("correctAnswer","questionText");
        }
        var assigned = studentQuizzes.start(email,quiz.getId(),"127.0.0.1","test");
        em.flush();
        em.clear();
        var first = assigned.get(0);
        assertThat(first.getDeadline()).isAfter(Instant.now());
        var draft = new com.infobeans.ibnextstep.quiz.dto.AutoSaveRequest();
        draft.setAnswers(java.util.Map.of(first.getAssignmentId(),List.of("3")));
        studentQuizzes.autoSave(email,quiz.getId(),draft);
        em.flush();
        em.clear();
        var resumed = studentQuizzes.start(email,quiz.getId(),"127.0.0.1","test").get(0);
        assertThat(resumed.getDeadline().toEpochMilli()).isCloseTo(first.getDeadline().toEpochMilli(),within(1L));
        assertThat(resumed.getSavedAnswer()).containsExactly("3");
        var submission = new com.infobeans.ibnextstep.quiz.dto.SubmitQuizRequest();
        submission.setAnswers(java.util.Map.of(assigned.get(0).getAssignmentId(),List.of("4")));
        assertThat(studentQuizzes.submit(email,quiz.getId(),submission).getPercentage()).isEqualTo(100);
    }
    @Autowired com.infobeans.ibnextstep.course.CourseRepository courses;
    @Autowired com.infobeans.ibnextstep.assignment.AssignmentService tasks;
    @Autowired com.infobeans.ibnextstep.assignment.StudentAssignmentService submissions;
    @Autowired com.infobeans.ibnextstep.material.StudyMaterialService materials;
    @Autowired com.infobeans.ibnextstep.material.StudentStudyMaterialService library;
    @Autowired com.infobeans.ibnextstep.mockinterview.MockInterviewService interviews;
    @Autowired com.infobeans.ibnextstep.resume.ResumeService resumes;
    @Autowired com.infobeans.ibnextstep.studentevaluation.StudentEvaluationService evaluations;
    @Autowired com.infobeans.ibnextstep.codingassessment.TrainerAssessmentService exams;
    @Autowired com.infobeans.ibnextstep.codingassessment.StudentAssessmentService attempts;

    private static final String TRAINER = "teacher@example.test";
    private static final String STUDENT = "learner@example.test";

    private Batch classroom() {
        var teacher = users.save(User.builder().firstName("Test").lastName("Teacher").email(TRAINER).password("unused")
                .role(Role.TRAINER).trainerType(TrainerType.TECHNICAL).status(UserStatus.ACTIVE).build());
        var learner = users.save(User.builder().firstName("Test").lastName("Learner").email(STUDENT)
                .role(Role.STUDENT).status(UserStatus.ACTIVE).build());
        var course = courses.save(com.infobeans.ibnextstep.course.Course.builder().name("Java").active(true).build());
        return batches.saveAndFlush(Batch.builder().name("Class").status(Batch.BatchStatus.ACTIVE)
                .technicalTrainerId(teacher.getId()).studentIds(List.of(learner.getId())).courseId(course.getId()).build());
    }

    private void reload() {
        em.flush();
        em.clear();
    }

    @Test @Transactional
    void assignmentSubmissionAndGrade() {
        Batch b = classroom();
        var request = new CreateAssignmentRequest();
        request.setTitle("Java practice");
        request.setSkillType(TrainerType.TECHNICAL);
        request.setCourseId(b.getCourseId());
        request.setBatchIds(List.of(b.getId()));
        request.setDueDate(Instant.now().plusSeconds(86400));
        var question = new AssignmentQuestionRequest();
        question.setQuestionText("Explain a Java interface");
        request.setQuestions(List.of(question));
        request.setPublishOption(PublishOption.PUBLISH_NOW);
        String id = tasks.create(TRAINER,request,List.of()).getId();
        reload();
        assertThat(submissions.listAvailable(STUDENT)).hasSize(1);
        var answer = new AnswerRequest();
        answer.setQuestionId(submissions.getDetail(STUDENT,id).getQuestions().get(0).getId());
        answer.setTextAnswer("It describes a contract.");
        var submission = new SubmitAssignmentRequest();
        submission.setAnswers(List.of(answer));
        submissions.submit(STUDENT,id,submission,List.of());
        reload();
        var grade = new GradeSubmissionRequest();
        grade.setFeedback("Good");
        grade.setRating(4);
        tasks.grade(TRAINER,id,b.getStudentIds().get(0),grade);
        reload();
        assertThat(submissions.getDetail(STUDENT,id).getMySubmission().getRating()).isEqualTo(4);
    }

    @Test @Transactional
    void materialsPublishAndWithdraw() {
        Batch b = classroom();
        var request = new com.infobeans.ibnextstep.material.dto.StudyMaterialRequest();
        request.setTitle("Reference");
        request.setCourseId(b.getCourseId());
        request.setSkillType(TrainerType.TECHNICAL);
        request.setBatchIds(List.of(b.getId()));
        request.setContentType(com.infobeans.ibnextstep.material.ContentType.EXTERNAL_RESOURCE_LINK);
        request.setExternalUrl("https://example.org/lesson");
        request.setPublishOption(PublishOption.SAVE_AS_DRAFT);
        String id = materials.upload(TRAINER,request,List.of()).getId();
        assertThat(library.listAvailable(STUDENT)).isEmpty();
        materials.publishNow(TRAINER,id);
        reload();
        assertThat(library.getOne(STUDENT,id).getTitle()).isEqualTo("Reference");
        materials.unpublish(TRAINER,id);
        reload();
        assertThat(library.listAvailable(STUDENT)).isEmpty();
    }

    @Test @Transactional
    void interviewsAndEvaluationHistory() {
        Batch b = classroom();
        String student = b.getStudentIds().get(0);
        var request = new com.infobeans.ibnextstep.mockinterview.dto.CreateMockInterviewRequest();
        request.setBatchId(b.getId());
        request.setStudentIds(List.of(student));
        request.setScheduledAt(Instant.now().plusSeconds(3600));
        request.setInterviewType(com.infobeans.ibnextstep.mockinterview.InterviewType.TECHNICAL);
        String id = interviews.create(TRAINER,request).get(0).getId();
        interviews.markConducted(TRAINER,id);
        var scores = new com.infobeans.ibnextstep.mockinterview.dto.MockInterviewEvaluationRequest();
        scores.setScores(java.util.Map.of("Java",8,"SQL",6));
        interviews.submitEvaluation(TRAINER,id,scores);
        reload();
        interviews.publish(TRAINER,id);
        var review = new com.infobeans.ibnextstep.studentevaluation.dto.SubmitEvaluationRequest();
        var values = new java.util.HashMap<String,Integer>();
        evaluations.getRubric(TRAINER).getSkills().forEach(skill -> values.put(skill,8));
        review.setSkillScores(values);
        review.setRemarks("Practice SQL");
        evaluations.submit(TRAINER,student,review);
        reload();
        assertThat(evaluations.getHistoryForStudent(student)).hasSize(1);
    }

    @Test @Transactional
    void trainerInterviewFilterUsesInclusiveInstantsAndKeepsStudentScope() throws Exception {
        var batch = classroom();
        var student = batch.getStudentIds().get(0);
        var request = new CreateMockInterviewRequest();
        request.setBatchId(batch.getId());
        request.setStudentIds(List.of(student));
        request.setInterviewType(InterviewType.TECHNICAL);
        // 08:42 to 11:42 in Asia/Kolkata. Include the endpoints and exclude their neighbours.
        for (String time : List.of("03:11:59", "03:12:00", "06:12:00", "06:12:01")) {
            request.setScheduledAt(Instant.parse("2026-12-20T" + time + "Z"));
            interviews.create(TRAINER, request);
        }
        reload();
        String token = jwt.generateToken(TRAINER, java.util.Map.of("role", "TRAINER"));
        String path = "/api/trainer/mock-interviews";
        mvc.perform(get(path).header("Authorization", "Bearer " + token)
                        .param("batchId", batch.getId()).param("studentId", student)
                        .param("interviewType", "TECHNICAL").param("status", "SCHEDULED")
                        .param("scheduledFrom", "2026-12-20T03:12:00.000Z")
                        .param("scheduledTo", "2026-12-20T06:12:00.000Z"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(2));
        mvc.perform(get(path).header("Authorization", "Bearer " + token)
                        .param("scheduledTo", "2026-12-20T08:42:00+05:30"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(2));
        mvc.perform(get(path).header("Authorization", "Bearer " + token)
                        .param("scheduledFrom", "2026-12-20T06:12:00Z"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(2));
        mvc.perform(get(path).header("Authorization", "Bearer " + token)
                        .param("studentId", "another-student"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.totalElements").value(0));
    }

    @Test @Transactional
    void invalidInterviewFiltersReturnHelpfulBadRequests() throws Exception {
        classroom();
        String token = jwt.generateToken(TRAINER, java.util.Map.of("role", "TRAINER"));
        String path = "/api/trainer/mock-interviews";
        for (String field : List.of("scheduledFrom", "scheduledTo")) {
            mvc.perform(get(path).header("Authorization", "Bearer " + token)
                            .param(field, "2026-12-20T08:42"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Choose a date and time with a time zone."));
        }
        mvc.perform(get(path).header("Authorization", "Bearer " + token)
                        .param("scheduledFrom", "2026-12-20T06:12:00Z")
                        .param("scheduledTo", "2026-12-20T03:12:00Z"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("The end time must be on or after the start time."));
    }

    @Test @Transactional
    void resumeUploadReviewAndRevision() {
        var b = classroom();
        var file = new org.springframework.mock.web.MockMultipartFile("file","sample.pdf","application/pdf",
                "%PDF-1.4 test file".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        resumes.uploadVersion(STUDENT,file);
        reload();
        var review = new com.infobeans.ibnextstep.resume.dto.ReviewResumeRequest();
        review.setStatus(com.infobeans.ibnextstep.resume.ResumeStatus.NEEDS_CHANGES);
        review.setScore(65.0);
        review.setSuggestions("Add a project");
        resumes.review(TRAINER,b.getStudentIds().get(0),review);
        reload();
        resumes.uploadVersion(STUDENT,file);
        reload();
        assertThat(resumes.myResume(STUDENT).getVersions()).hasSize(2);
    }

    @Test @Transactional
    void assessmentDraftAndCompletion() {
        var b = classroom();
        var request = new CreateAssessmentRequest();
        request.setTitle("Practice");
        request.setMaxAttempts(2);
        request.setBatchId(b.getId());
        request.setDurationMinutes(20);
        request.setStartTime(Instant.now().minusSeconds(30));
        request.setEndTime(Instant.now().plusSeconds(3600));
        request.setAllowedLanguages(List.of(ProgrammingLanguage.JAVA));
        String id = exams.create(TRAINER,request).getId();
        var q = new CreateQuestionRequest();
        q.setTitle("Sum");
        q.setProblemStatement("Add two integers");
        q.setDifficulty(CodingDifficulty.EASY);
        q.setAllowedLanguages(request.getAllowedLanguages());
        q.setMarks(5);
        var sample = new CreateQuestionRequest.TestCaseInput();
        sample.setInput("2 3");
        sample.setExpectedOutput("5");
        q.setPublicTestCases(List.of(sample));
        q.setHiddenTestCases(List.of());
        String qid = exams.addQuestion(TRAINER,id,q).getId();
        reload();
        exams.publish(TRAINER,id);
        reload();
        assertThat(attempts.listAssigned(STUDENT)).hasSize(1);
        attempts.start(STUDENT,id,"127.0.0.1","test","test");
        var camera = attempts.recordWarning(STUDENT,id,com.infobeans.ibnextstep.codingassessment.WarningType.FACE_MISSING);
        assertThat(camera.get("strikes")).isEqualTo(0);
        attempts.recordWarning(STUDENT,id,com.infobeans.ibnextstep.codingassessment.WarningType.COPY_ATTEMPT);
        attempts.recordWarning(STUDENT,id,com.infobeans.ibnextstep.codingassessment.WarningType.TAB_SWITCH);
        reload();
        var third = attempts.recordWarning(STUDENT,id,com.infobeans.ibnextstep.codingassessment.WarningType.FULLSCREEN_EXIT);
        assertThat(third.get("autoSubmitted")).isEqualTo(true);
        reload();
        assertThat(attempts.start(STUDENT,id,"127.0.0.1","test","test").getAttemptNumber()).isEqualTo(2);
        var draft = new SaveDraftRequest();
        draft.setLanguage(ProgrammingLanguage.JAVA);
        draft.setCode("class Main {}");
        attempts.saveDraft(STUDENT,id,qid,draft);
        reload();
        assertThat(attempts.getQuestion(STUDENT,id,qid)).isNotNull();
        org.mockito.Mockito.when(piston.execute(ProgrammingLanguage.JAVA,draft.getCode(),"2 3",2,256))
                .thenReturn(com.infobeans.ibnextstep.codingassessment.piston.PistonResult.builder()
                        .runCode(0).stdout("5").build());
        var code = new com.infobeans.ibnextstep.codingassessment.dto.SubmitCodeRequest();
        code.setCode(draft.getCode());
        code.setLanguage(ProgrammingLanguage.JAVA);
        assertThat(attempts.submitQuestion(STUDENT,id,qid,code).getMarksAwarded()).isEqualTo(5);
        attempts.submitQuestion(STUDENT,id,qid,code);
        reload();
        var completed = attempts.completeAssessment(STUDENT,id);
        assertThat(completed.getTotalMarksAwarded()).isEqualTo(5);
        assertThat(completed.getSubmittedAt()).isNotNull();
    }

    @Test @Transactional
    void smtpFailureReturnsServiceUnavailable() throws Exception {
        var user = users.saveAndFlush(User.builder().email("otp@example.test").twoFactorEnabled(true).status(UserStatus.ACTIVE)
                .role(Role.STUDENT).password(encoder.encode("sample-password")).build());
        org.mockito.Mockito.doThrow(new org.springframework.mail.MailSendException("sensitive-detail"))
            .when(mail).sendOtp(org.mockito.ArgumentMatchers.anyString(),org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyString());
        var response = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/login")
                .contentType("application/json").content("{\"email\":\"otp@example.test\",\"password\":\"sample-password\"}"))
                .andReturn().getResponse();
        assertThat(response.getStatus()).isEqualTo(503);
        assertThat(response.getContentAsString()).doesNotContain("sensitive-detail");
    }
    @org.springframework.test.context.bean.override.mockito.MockitoBean
    com.infobeans.ibnextstep.codingassessment.piston.PistonClient piston;

    @Autowired com.infobeans.ibnextstep.user.UserService accounts;
    @Autowired com.infobeans.ibnextstep.department.DepartmentService departments;
    @Autowired com.infobeans.ibnextstep.course.CourseService training;
    @Autowired com.infobeans.ibnextstep.batch.BatchService groups;
    @Autowired com.infobeans.ibnextstep.profile.ProfileService profiles;
    @Autowired com.infobeans.ibnextstep.notification.NotificationService notifications;
    @Autowired com.infobeans.ibnextstep.dashboard.ReportExportService reports;

    @Test @Transactional
    @WithMockUser(username="administrator@example.test",roles="ADMIN")
    void adminOnboardingAndExports() {
        var dept = new com.infobeans.ibnextstep.department.dto.DepartmentRequest();
        dept.setName("Development");
        var departmentId = departments.create(dept).getId();
        var request = new com.infobeans.ibnextstep.user.dto.CreateUserRequest();
        request.setFirstName("Test");
        request.setLastName("User");
        request.setRole(Role.STUDENT);
        request.setEmail(STUDENT);
        request.setDepartmentId(departmentId);
        var student = accounts.createUser(request);
        request.setRole(Role.TRAINER);
        request.setTrainerType(TrainerType.TECHNICAL);
        request.setEmail(TRAINER);
        var trainer = accounts.createUser(request);
        var skill = new com.infobeans.ibnextstep.course.dto.SkillRequest();
        skill.setName("Interfaces");
        var links = new com.infobeans.ibnextstep.course.dto.AssignSkillsRequest();
        links.setSkillIds(List.of(training.createSkill(skill).getId()));
        var course = new com.infobeans.ibnextstep.course.dto.CourseRequest();
        course.setName("Java");
        String courseId = training.create(course).getId();
        training.assignSkills(courseId,links);
        var batch = new com.infobeans.ibnextstep.batch.dto.BatchRequest();
        batch.setName("Morning");
        batch.setCourseId(courseId);
        batch.setStartDate(java.time.LocalDate.now());
        batch.setEndDate(java.time.LocalDate.now().plusMonths(2));
        String id = groups.create(batch).getId();
        var assign = new com.infobeans.ibnextstep.batch.dto.AssignTrainerRequest();
        assign.setTrainerId(trainer.getId());
        groups.assignTechnicalTrainer(id,assign);
        var roster = new com.infobeans.ibnextstep.batch.dto.AssignStudentsRequest();
        roster.setStudentIds(List.of(student.getId()));
        groups.assignStudents(id,roster);
        reload();
        assertThat(batches.findByStudentIdsContaining(student.getId())).hasSize(1);
        assertThat(reports.exportUsersToExcel()).startsWith((byte)80,(byte)75);
        assertThat(reports.exportUsersToPdf()).startsWith((byte)37,(byte)80);
        accounts.setStatus(student.getId(),false);
        assertThat(accounts.getById(student.getId()).getStatus()).isEqualTo(UserStatus.INACTIVE);
    }

    @Test @Transactional
    void passwordResetProfileAndNotifications() {
        String sid = classroom().getStudentIds().get(0);
        var forgot = new com.infobeans.ibnextstep.auth.dto.ForgotPasswordRequest();
        forgot.setEmail(STUDENT);
        login.forgotPassword(forgot);
        var reset = new com.infobeans.ibnextstep.auth.dto.ResetPasswordRequest();
        reset.setEmail(STUDENT);
        reset.setOtp(users.findById(sid).orElseThrow().getOtpCode());
        reset.setNewPassword("Temporary-test-123!");
        login.resetPassword(reset);
        reload();
        var change = new com.infobeans.ibnextstep.profile.dto.ChangePasswordRequest();
        change.setCurrentPassword(reset.getNewPassword());
        change.setNewPassword("Another-test-123!");
        profiles.changePassword(STUDENT,change);
        var edit = new com.infobeans.ibnextstep.profile.dto.UpdateProfileRequest();
        edit.setFirstName("Updated");
        profiles.updateProfile(STUDENT,edit);
        reload();
        assertThat(profiles.getProfile(STUDENT).getFirstName()).isEqualTo("Updated");
        assertThat(encoder.matches(change.getNewPassword(),users.findById(sid).orElseThrow().getPassword())).isTrue();
        notifications.sendToUser(sid,"Published","New material","TRAINER");
        var page = org.springframework.data.domain.PageRequest.of(0,10);
        var note = notifications.myNotifications(sid,page).getContent().get(0);
        assertThatThrownBy(() -> notifications.markAsRead(note.getId(),"other"))
                .isInstanceOf(com.infobeans.ibnextstep.common.exception.BadRequestException.class);
        notifications.markAsRead(note.getId(),sid);
        reload();
        assertThat(notifications.myNotifications(sid,page).getContent().get(0).isRead()).isTrue();
    }

    @Test
    void csvImportRollsBackAccountIfDeliveryFails() {
        String email="failed-import@example.test";
        org.mockito.Mockito.doThrow(new org.springframework.mail.MailSendException("private detail"))
                .when(mail).sendNewAccountCredentials(org.mockito.ArgumentMatchers.eq(email),
                        org.mockito.ArgumentMatchers.anyString());
        var csv = new org.springframework.mock.web.MockMultipartFile("file","users.csv","text/csv",
                ("firstName,lastName,email,role\nTest,Student,"+email+",STUDENT\n")
                        .getBytes(java.nio.charset.StandardCharsets.UTF_8));
        var result = accounts.bulkImportUsers(csv);
        assertThat(result.getFailureCount()).isEqualTo(1);
        assertThat(users.findByEmail(email)).isEmpty();
    }
    @Autowired CompanyService companies;
    @Autowired PlacementService drives;
    @Autowired PlacementDashboardService analytics;
    @Autowired PlacementReportExportService placementReports;

    @Test @Transactional
    void recruitmentDriveInterviewAndReports() {
        classroom();
        var hr = users.save(User.builder().email("manager@example.test").firstName("Test")
                .lastName("Recruiter").role(Role.HR).status(UserStatus.ACTIVE).build());
        var company = new com.infobeans.ibnextstep.placement.dto.CreateCompanyRequest();
        company.setName("Example");
        var request = new com.infobeans.ibnextstep.placement.dto.CreatePlacementRequest();
        request.setCompanyId(companies.create(hr,company).getId());
        request.setType(PlacementType.CAMPUS);
        request.setTitle("Developer");
        request.setApplicationDeadline(Instant.now().plusSeconds(3600));
        String job = drives.create(hr,request).getId();
        var brochure = new org.springframework.mock.web.MockMultipartFile("file","drive.pdf","application/pdf",
                "%PDF-1.4 sample".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        drives.uploadPdf(hr,job,brochure);
        drives.publish(hr,job);
        reload();
        var learner = users.findByEmail(STUDENT).orElseThrow();
        String id = pipeline.apply(learner,job).getId();
        pipeline.shortlist(hr,id);
        var interview = new com.infobeans.ibnextstep.placement.dto.ScheduleInterviewRequest();
        interview.setRoundType("Technical");
        interview.setDurationMinutes(30);
        interview.setScheduledAt(Instant.now().plusSeconds(7200));
        pipeline.scheduleRound(hr,id,interview);
        reload();
        var feedback = new com.infobeans.ibnextstep.placement.dto.UpdateInterviewResultRequest();
        feedback.setResult(InterviewRoundResult.QUALIFIED);
        pipeline.updateRoundResult(hr,id,1,feedback);
        reload();
        assertThat(pipeline.getOne(id).getRounds().get(0).getResult()).isEqualTo(InterviewRoundResult.QUALIFIED);
        pipeline.selectCandidate(hr,id);
        drives.close(hr,job);
        reload();
        var dashboard = analytics.getAdminDashboard();
        assertThat(placementReports.exportToExcel(dashboard)).startsWith((byte)80,(byte)75);
        assertThat(placementReports.exportToPdf(dashboard)).startsWith((byte)37,(byte)80);
    }

    @Test @Transactional
    void swaggerRoleSmoke() throws Exception {
        var json = new com.fasterxml.jackson.databind.ObjectMapper();
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/health"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.data.release").isNotEmpty())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.data.mysql").value("UP"));
        var docs = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/v3/api-docs"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                .andReturn().getResponse();
        var paths = json.readTree(docs.getContentAsByteArray()).path("paths");
        assertThat(paths.size()).isPositive();
        var results = new java.util.ArrayList<String>();
        for (var role : Role.values()) {
            String email = role.name().toLowerCase() + "-swagger@example.test";
            String password = java.util.UUID.randomUUID().toString();
            var user = users.save(User.builder().email(email).password(encoder.encode(password))
                    .role(role).status(UserStatus.ACTIVE).twoFactorEnabled(true).firstName("Swagger").lastName("Test").build());
            em.flush();
            authPost("/api/auth/login", java.util.Map.of("email",email,"password",password));
            em.flush();
            em.clear();
            String otp = users.findById(user.getId()).orElseThrow().getOtpCode();
            var response = authPost("/api/auth/verify-login-otp", java.util.Map.of("email",email,"otp",otp));
            String token = json.readTree(response).at("/data/token").asText();
            assertThat(token).isNotBlank();
            var lookups = java.util.Map.of(
                    "/api/student/options/batches", Role.STUDENT,
                    "/api/hr/options/departments", Role.HR,
                    "/api/admin/options/applications?studentId=" + user.getId(), Role.ADMIN);
            for (var lookup : lookups.entrySet()) {
                var status = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .get(lookup.getKey()).header("Authorization", "Bearer " + token))
                        .andReturn().getResponse().getStatus();
                assertThat(status).as("%s accessing %s", role, lookup.getKey())
                        .isEqualTo(lookup.getValue() == role ? 200 : 403);
            }
            for (var it = paths.fieldNames(); it.hasNext();) {
                String path = it.next();
                if (path.contains("{") || !paths.path(path).has("get")) continue;
                boolean required = false;
                for (var param : paths.path(path).path("get").path("parameters"))
                    required |= param.path("required").asBoolean();
                if (required) continue;
                var result = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(path)
                        .header("Authorization","Bearer " + token)).andReturn().getResponse();
                results.add(role + " " + result.getStatus() + " " + path);
            }
            java.nio.file.Files.write(java.nio.file.Path.of("target/swagger-check.txt"),results);
        }
        assertThat(results).isNotEmpty().noneMatch(line -> line.matches("[A-Z]+ 5[0-9]{2} .*"));
    }

    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.EnumSource(Role.class)
    @Transactional
    void optionalLoginOtp(Role role) throws Exception {
        var json = new com.fasterxml.jackson.databind.ObjectMapper();
        String email = role.name().toLowerCase() + "-security@example.test";
        String password = java.util.UUID.randomUUID().toString();
        var student = users.saveAndFlush(User.builder().role(role).email(email).status(UserStatus.ACTIVE)
                .password(encoder.encode(password)).mustChangePassword(false).build());
        var credentials = java.util.Map.of("email", email, "password", password);
        var direct = json.readTree(authPost("/api/auth/login", credentials)).path("data");
        assertThat(direct.path("token").asText("")).isNotBlank();
        assertThat(direct.path("otpRequired").asBoolean()).isFalse();
        org.mockito.Mockito.verifyNoInteractions(mail);
        String bearer = "Bearer " + direct.get("token").asText();
        for (boolean enabled : new boolean[]{true, false}) {
            mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                    .put("/api/profile/two-factor").header("Authorization", bearer)
                    .contentType("application/json").content(json.writeValueAsBytes(java.util.Map.of(
                            "enabled", enabled, "currentPassword", password))))
                    .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                    .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                            .jsonPath("$.data.twoFactorEnabled").value(enabled));
            em.flush();
            em.clear();
            var result = json.readTree(authPost("/api/auth/login", credentials)).path("data");
            assertThat(result.get("otpRequired").asBoolean()).isEqualTo(enabled);
            if (enabled) {
                assertThat(result.path("token").asText("")).isEmpty();
                String otp = users.findById(student.getId()).orElseThrow().getOtpCode();
                var verified = json.readTree(authPost("/api/auth/verify-login-otp",
                        java.util.Map.of("email", email, "otp", otp)));
                assertThat(verified.at("/data/token").asText("")).isNotBlank();
            } else {
                assertThat(result.path("token").asText("")).isNotBlank();
            }
        }
    }

    private byte[] authPost(String path, java.util.Map<String,String> body) throws Exception {
        return mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(path)
                .contentType("application/json")
                .content(new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsBytes(body)))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().is2xxSuccessful())
                .andReturn().getResponse().getContentAsByteArray();
    }
}
