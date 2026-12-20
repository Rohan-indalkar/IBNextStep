package com.infobeans.ibnextstep.quiz;

import com.infobeans.ibnextstep.audit.AuditLogService;
import com.infobeans.ibnextstep.batch.Batch;
import com.infobeans.ibnextstep.batch.BatchRepository;
import com.infobeans.ibnextstep.common.PagedResponse;
import com.infobeans.ibnextstep.common.exception.BadRequestException;
import com.infobeans.ibnextstep.common.exception.ResourceNotFoundException;
import com.infobeans.ibnextstep.notification.NotificationService;
import com.infobeans.ibnextstep.quiz.ai.AiQuizGenerationService;
import com.infobeans.ibnextstep.quiz.dto.*;
import com.infobeans.ibnextstep.user.Role;
import com.infobeans.ibnextstep.user.User;
import com.infobeans.ibnextstep.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class TrainerQuizService {

    private final QuizRepository quizRepository;
    private final QuestionBankRepository questionBankRepository;
    private final BatchRepository batchRepository;
    private final UserRepository userRepository;
    private final AiQuizGenerationService aiQuizGenerationService;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    @org.springframework.transaction.annotation.Transactional
    public Quiz manual(String email, GenerateQuizRequest request) {
        User trainer=getTrainer(email);
        verifyBatchOwnership(trainer.getId(),request.getBatchId());
        Instant now=Instant.now();
        return quizRepository.save(Quiz.builder().title(request.getTitle()==null ? request.getTopic():request.getTitle())
                .batchId(request.getBatchId()).trainerId(trainer.getId()).durationMinutes(request.getDurationMinutes())
                .passingPercentage(request.getPassingPercentage()).topic(request.getTopic()).language(request.getLanguage())
                .difficulty(request.getDifficulty()).questionTypes(request.getQuestionTypes()).prompt(request.getPrompt())
                .questionCount(0).questions(new ArrayList<>()).status(QuizStatus.DRAFT).createdAt(now).updatedAt(now).build());
    }

    public Quiz reorder(String email,String id,List<Integer> order) {
        Quiz quiz=getOwnedDraftQuiz(email,id);
        if (order.size()!=quiz.getQuestions().size() || new java.util.HashSet<>(order).size()!=order.size() || order.stream().anyMatch(java.util.Objects::isNull))
            throw new BadRequestException("Include each question once");
        List<Quiz.QuizQuestionEntry> entries = order.stream().map(n->findEntry(quiz,n)).toList();
        for(int i=0;i<entries.size();i++) entries.get(i).setOrder(i);
        quiz.setQuestions(new ArrayList<>(entries));
        quiz.setUpdatedAt(Instant.now());
        return quizRepository.save(quiz);
    }

    private void validateQuestions(Quiz quiz) {
        if(quiz.getQuestions()==null || quiz.getQuestions().isEmpty() || quiz.getQuestions().size()>100)
            throw new BadRequestException("Include 1 to 100 questions before publishing");
        for(var entry:quiz.getQuestions()) {
            var q=entry.getQuestion();
            if(q==null || q.getType()==null || q.getQuestionText()==null || q.getQuestionText().isBlank() || q.getMarks()<1 || q.getMarks()>1000)
                throw new BadRequestException("Check question text, type and marks");
            List<String> options = q.getOptions()==null ? List.of() : q.getOptions();
            boolean choice=q.getType()==QuestionType.MCQ || q.getType()==QuestionType.TRUE_FALSE || q.getType()==QuestionType.MULTIPLE_SELECT;
            if(choice && (options.size()<2 || options.stream().anyMatch(o->o==null || o.isBlank()) ||
                    options.stream().map(String::strip).map(v->v.toLowerCase(java.util.Locale.ROOT)).distinct().count()!=options.size()))
                throw new BadRequestException("Supply at least two distinct choices");
            if(q.getType()==QuestionType.MULTIPLE_SELECT){
                if(q.getCorrectAnswers()==null || q.getCorrectAnswers().isEmpty() || !options.containsAll(q.getCorrectAnswers()))
                    throw new BadRequestException("Choose the correct answers from the options");
            } else if(q.getCorrectAnswer()==null || q.getCorrectAnswer().isBlank() || (choice && !options.contains(q.getCorrectAnswer())))
                throw new BadRequestException("Check the answer key for question "+(entry.getOrder()+1));
        }
    }

    @org.springframework.transaction.annotation.Transactional
    public Quiz schedule(String email,String id, Instant at) {
        Quiz quiz=quizRepository.lockDraft(id).orElseThrow(()->new ResourceNotFoundException("Quiz not found"));
        if(!quiz.getTrainerId().equals(getTrainer(email).getId())) throw new BadRequestException("Only your own quiz can be scheduled");
        if(at==null && quiz.getStatus()==QuizStatus.SCHEDULED) {
            quiz.setScheduledAt(null);
            quiz.setStatus(QuizStatus.DRAFT);
        } else {
            if(quiz.getStatus()!=QuizStatus.DRAFT || at==null || !at.isAfter(Instant.now()))
                throw new BadRequestException("Choose a future time for a draft quiz");
            verifyBatchOwnership(quiz.getTrainerId(),quiz.getBatchId());
            validateQuestions(quiz);
            quiz.setScheduledAt(at);
            quiz.setStatus(QuizStatus.SCHEDULED);
        }
        quiz.setUpdatedAt(Instant.now());
        return quizRepository.save(quiz);
    }

    @org.springframework.transaction.annotation.Transactional
    public void publishDue(String id) {
        var quiz=quizRepository.lockDraft(id).orElse(null);
        if(quiz==null || quiz.getStatus()!=QuizStatus.SCHEDULED || quiz.getScheduledAt().isAfter(Instant.now())) return;
        var trainer=userRepository.findById(quiz.getTrainerId()).orElseThrow();
        verifyBatchOwnership(trainer.getId(),quiz.getBatchId());
        release(trainer.getEmail(),quiz);
    }

    public Quiz generate(String trainerEmail, GenerateQuizRequest request) {
        User trainer = getTrainer(trainerEmail);
        verifyBatchOwnership(trainer.getId(), request.getBatchId());

        List<Question> generated = aiQuizGenerationService.generateQuestions(request);

        List<Quiz.QuizQuestionEntry> entries = new ArrayList<>();
        int order = 0;
        for (Question q : generated) {
            // Every AI-generated question is permanently stored in the Question Bank for reuse.
            QuestionBankItem bankItem = QuestionBankItem.builder()
                    .question(q)
                    .topic(request.getTopic())
                    .subTopics(request.getSubTopics())
                    .technology(request.getTopic())
                    .generatedByTrainerId(trainer.getId())
                    .aiGenerated(true)
                    .createdAt(Instant.now())
                    .build();
            bankItem = questionBankRepository.save(bankItem);

            entries.add(Quiz.QuizQuestionEntry.builder()
                    .questionBankId(bankItem.getId())
                    .question(q)
                    .order(order++)
                    .build());
        }

        Quiz quiz = Quiz.builder()
                .title(request.getTitle() != null && !request.getTitle().isBlank() ? request.getTitle() : request.getTopic() + " Quiz")
                .prompt(request.getPrompt())
                .topic(request.getTopic())
                .subTopics(request.getSubTopics())
                .difficulty(request.getDifficulty())
                .questionCount(entries.size())
                .durationMinutes(request.getDurationMinutes())
                .passingPercentage(request.getPassingPercentage())
                .batchId(request.getBatchId())
                .language(request.getLanguage())
                .questionTypes(request.getQuestionTypes())
                .questions(entries)
                .status(QuizStatus.DRAFT)
                .trainerId(trainer.getId())
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();

        quiz = quizRepository.save(quiz);
        audit(trainer, "QUIZ_GENERATED", "AI-generated quiz '" + quiz.getTitle() + "' (" + entries.size() + " questions)");
        return quiz;
    }

    public Quiz update(String trainerEmail, String quizId, UpdateQuizRequest request) {
        Quiz quiz = getOwnedDraftQuiz(trainerEmail, quizId);
        if (request.getTitle() != null) quiz.setTitle(request.getTitle());
        if (request.getDurationMinutes() != null) quiz.setDurationMinutes(request.getDurationMinutes());
        if (request.getPassingPercentage() != null) quiz.setPassingPercentage(request.getPassingPercentage());
        quiz.setUpdatedAt(Instant.now());
        return quizRepository.save(quiz);
    }

    public Quiz editQuestion(String trainerEmail, String quizId, int questionOrder, EditQuestionRequest request) {
        Quiz quiz = getOwnedDraftQuiz(trainerEmail, quizId);
        Quiz.QuizQuestionEntry entry = findEntry(quiz, questionOrder);
        entry.setQuestion(request.getQuestion());
        entry.setQuestionBankId(null);
        quiz.setUpdatedAt(Instant.now());
        return quizRepository.save(quiz);
    }

    public Quiz deleteQuestion(String trainerEmail, String quizId, int questionOrder) {
        Quiz quiz = getOwnedDraftQuiz(trainerEmail, quizId);
        boolean removed = quiz.getQuestions().removeIf(e -> e.getOrder() == questionOrder);
        if (!removed) {
            throw new ResourceNotFoundException("No question at position " + questionOrder);
        }
        quiz.setQuestionCount(quiz.getQuestions().size());
        quiz.setUpdatedAt(Instant.now());
        return quizRepository.save(quiz);
    }

    public Quiz addQuestion(String trainerEmail, String quizId, AddQuestionRequest request) {
        Quiz quiz = getOwnedDraftQuiz(trainerEmail, quizId);
        int nextOrder = quiz.getQuestions().stream().mapToInt(Quiz.QuizQuestionEntry::getOrder).max().orElse(-1) + 1;
        quiz.getQuestions().add(Quiz.QuizQuestionEntry.builder()
                .question(request.getQuestion())
                .order(nextOrder)
                .build());
        quiz.setQuestionCount(quiz.getQuestions().size());
        quiz.setUpdatedAt(Instant.now());
        return quizRepository.save(quiz);
    }

    public Quiz regenerateQuestion(String trainerEmail, String quizId, int questionOrder, RegenerateQuestionRequest request) {
        Quiz quiz = getOwnedDraftQuiz(trainerEmail, quizId);
        Quiz.QuizQuestionEntry entry = findEntry(quiz, questionOrder);

        Question replacement = aiQuizGenerationService.regenerateSingle(
                quiz.getTopic(), entry.getQuestion().getDifficulty(), entry.getQuestion().getType(),
                request.getAdditionalInstruction());

        entry.setQuestion(replacement);
        entry.setQuestionBankId(null);
        quiz.setUpdatedAt(Instant.now());
        return quizRepository.save(quiz);
    }

    public Quiz regenerateEntireQuiz(String trainerEmail, String quizId) {
        Quiz existing = getOwnedDraftQuiz(trainerEmail, quizId);

        GenerateQuizRequest request = new GenerateQuizRequest();
        request.setTitle(existing.getTitle());
        request.setPrompt(existing.getPrompt());
        request.setTopic(existing.getTopic());
        request.setSubTopics(existing.getSubTopics());
        request.setDifficulty(existing.getDifficulty());
        request.setQuestionCount(existing.getQuestionCount());
        request.setDurationMinutes(existing.getDurationMinutes());
        request.setPassingPercentage(existing.getPassingPercentage());
        request.setBatchId(existing.getBatchId());
        request.setLanguage(existing.getLanguage());
        request.setQuestionTypes(existing.getQuestionTypes());

        List<Question> generated = aiQuizGenerationService.generateQuestions(request);
        List<Quiz.QuizQuestionEntry> entries = IntStream.range(0, generated.size())
                .mapToObj(i -> Quiz.QuizQuestionEntry.builder().question(generated.get(i)).order(i).build())
                .toList();

        existing.setQuestions(new ArrayList<>(entries));
        existing.setUpdatedAt(Instant.now());
        return quizRepository.save(existing);
    }

    public void delete(String trainerEmail, String quizId) {
        Quiz quiz = getOwnedDraftQuiz(trainerEmail, quizId);
        quizRepository.delete(quiz);
    }

    @org.springframework.transaction.annotation.Transactional
    public Quiz publish(String trainerEmail, String quizId) {
        Quiz quiz=quizRepository.lockDraft(quizId).orElseThrow(()->new ResourceNotFoundException("Quiz not found"));
        if (quiz.getStatus()!=QuizStatus.DRAFT || !quiz.getTrainerId().equals(getTrainer(trainerEmail).getId()))
            throw new BadRequestException("Choose one of your drafts to publish");
        verifyBatchOwnership(quiz.getTrainerId(),quiz.getBatchId());
        return release(trainerEmail,quiz);
    }

    private Quiz release(String trainerEmail,Quiz quiz) {
        validateQuestions(quiz);
        for(var entry:quiz.getQuestions()) {
            if(entry.getQuestionBankId()==null) {
                var bank=questionBankRepository.save(QuestionBankItem.builder().question(entry.getQuestion())
                    .topic(quiz.getTopic()).generatedByTrainerId(quiz.getTrainerId()).createdAt(Instant.now()).build());
                entry.setQuestionBankId(bank.getId());
            }
        }
        quiz.setQuestionCount(quiz.getQuestions().size());
        if (quiz.getQuestions().isEmpty()) {
            throw new BadRequestException("Cannot publish a quiz with no questions");
        }

        Batch batch = batchRepository.findById(quiz.getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found: " + quiz.getBatchId()));

        quiz.setStatus(QuizStatus.PUBLISHED);
        quiz.setPublishedAt(Instant.now());
        quiz.setUpdatedAt(Instant.now());
        Quiz publishedQuiz = quizRepository.save(quiz);

        for (String studentId : batch.getStudentIds()) {
            notificationService.sendToUser(studentId, "New Quiz Assigned: " + publishedQuiz.getTitle(),
                    "A new quiz \"" + publishedQuiz.getTitle() + "\" has been assigned to you. "
                            + publishedQuiz.getQuestionCount() + " questions, " + publishedQuiz.getDurationMinutes()
                            + " minutes, passing score " + publishedQuiz.getPassingPercentage() + "%.",
                    "TRAINER","quizzes?item="+publishedQuiz.getId());
        }

        audit(getTrainer(trainerEmail), "QUIZ_PUBLISHED",
                "Published quiz '" + publishedQuiz.getTitle() + "' to " + batch.getStudentIds().size() + " students in batch " + batch.getName());
        return publishedQuiz;
    }
    public Page<Quiz> list(String trainerEmail, Pageable pageable) {
        return quizRepository.findByTrainerId(getTrainer(trainerEmail).getId(), pageable);
    }

    public Quiz getOne(String trainerEmail, String quizId) {
        return getOwnedQuiz(trainerEmail, quizId);
    }

    // ==================== helpers ====================

    private Quiz.QuizQuestionEntry findEntry(Quiz quiz, int order) {
        return quiz.getQuestions().stream()
                .filter(e -> e.getOrder() == order)
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("No question at position " + order));
    }

    private Quiz getOwnedDraftQuiz(String trainerEmail, String quizId) {
        Quiz quiz = getOwnedQuiz(trainerEmail, quizId);
        if (quiz.getStatus() != QuizStatus.DRAFT) {
            throw new BadRequestException("Only a DRAFT quiz can be edited — this one is " + quiz.getStatus());
        }
        return quiz;
    }

    private Quiz getOwnedQuiz(String trainerEmail, String quizId) {
        User trainer = getTrainer(trainerEmail);
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found: " + quizId));
        if (!quiz.getTrainerId().equals(trainer.getId())) {
            throw new BadRequestException("You can only manage quizzes you created");
        }
        return quiz;
    }

    private void verifyBatchOwnership(String trainerId, String batchId) {
        Batch batch = batchRepository.findById(batchId)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found: " + batchId));
        boolean isMine = trainerId.equals(batch.getTechnicalTrainerId()) || trainerId.equals(batch.getSoftSkillTrainerId());
        if (!isMine) {
            throw new BadRequestException("You are not assigned to batch: " + batch.getName());
        }
    }

    private User getTrainer(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Trainer account not found"));
        if (user.getRole() != Role.TRAINER) {
            throw new BadRequestException("Only trainers can perform this action");
        }
        return user;
    }

    private void audit(User trainer, String action, String details) {
        auditLogService.log(trainer.getId(), trainer.getEmail(), "TRAINER", action, details, null);
    }
}
