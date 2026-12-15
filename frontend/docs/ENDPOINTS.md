# IBNextStep API and screen index

See [OpenAPI](openapi.json) for all fields, required parameters, validation and nested response types. Screen paths under /work are relative to the signed-in role prefix. Access reflects controller restrictions. Ownership, enrolment and lifecycle restrictions are enforced by services. A mapping is not a live test result.

Method | Path | Access | Screen | Parameters | Body | Success response
---|---|---|---|---|---|---
GET | /api/admin/audit-logs | ADMIN | /admin/work/audit-logs | query query, query page, query size | — | ApiResponsePagedResponseAuditLog
GET | /api/admin/batches | ADMIN | /admin/work/batches | query name, query page, query size | — | ApiResponsePagedResponseBatch
POST | /api/admin/batches | ADMIN | /admin/work/batches | — | application/json BatchRequest | ApiResponseBatch
GET | /api/admin/batches/{id} | ADMIN | /admin/work/batches | path id * | — | ApiResponseBatch
PUT | /api/admin/batches/{id} | ADMIN | /admin/work/batches | path id * | application/json BatchRequest | ApiResponseBatch
PATCH | /api/admin/batches/{id}/deactivate | ADMIN | /admin/work/batches | path id * | — | ApiResponseBatch
PUT | /api/admin/batches/{id}/soft-skill-trainer | ADMIN | /admin/work/batches | path id * | application/json AssignTrainerRequest | ApiResponseBatch
PUT | /api/admin/batches/{id}/soft-skill-trainer/change | ADMIN | /admin/work/batches | path id * | application/json AssignTrainerRequest | ApiResponseBatch
PUT | /api/admin/batches/{id}/students | ADMIN | /admin/work/batches | path id * | application/json AssignStudentsRequest | ApiResponseBatch
POST | /api/admin/batches/{id}/students/bulk-import | ADMIN | /admin/work/batches | path id * | multipart/form-data {"type":"object","properties":{"file":{"type":"string","format":"binary"}},"required":["file"]} | ApiResponseBulkImportResult
DELETE | /api/admin/batches/{id}/students/{studentId} | ADMIN | /admin/work/batches | path id *, path studentId * | — | ApiResponseBatch
PUT | /api/admin/batches/{id}/technical-trainer | ADMIN | /admin/work/batches | path id * | application/json AssignTrainerRequest | ApiResponseBatch
PUT | /api/admin/batches/{id}/technical-trainer/change | ADMIN | /admin/work/batches | path id * | application/json AssignTrainerRequest | ApiResponseBatch
GET | /api/admin/batches/{id}/timetable | ADMIN | /admin/work/batches | path id * | — | ApiResponseListTimetableEntry
POST | /api/admin/batches/{id}/timetable | ADMIN | /admin/work/batches | path id * | application/json TimetableEntryRequest | ApiResponseBatch
GET | /api/admin/courses | ADMIN | /admin/work/courses | query name, query page, query size | — | ApiResponsePagedResponseCourse
POST | /api/admin/courses | ADMIN | /admin/work/courses | — | application/json CourseRequest | ApiResponseCourse
GET | /api/admin/courses/skills | ADMIN | /admin/work/courses | — | — | ApiResponseListSkill
POST | /api/admin/courses/skills | ADMIN | /admin/work/courses | — | application/json SkillRequest | ApiResponseSkill
PUT | /api/admin/courses/skills/{id} | ADMIN | /admin/work/courses | path id * | application/json SkillRequest | ApiResponseSkill
GET | /api/admin/courses/{id} | ADMIN | /admin/work/courses | path id * | — | ApiResponseCourse
PUT | /api/admin/courses/{id} | ADMIN | /admin/work/courses | path id * | application/json CourseRequest | ApiResponseCourse
PATCH | /api/admin/courses/{id}/deactivate | ADMIN | /admin/work/courses | path id * | — | ApiResponseCourse
PUT | /api/admin/courses/{id}/skills | ADMIN | /admin/work/courses | path id * | application/json AssignSkillsRequest | ApiResponseCourse
GET | /api/admin/dashboard/stats | ADMIN | /dashboard | — | — | ApiResponseAdminDashboardStats
GET | /api/admin/departments | ADMIN | /admin/work/departments | query name, query page, query size | — | ApiResponsePagedResponseDepartment
POST | /api/admin/departments | ADMIN | /admin/work/departments | — | application/json DepartmentRequest | ApiResponseDepartment
GET | /api/admin/departments/{id} | ADMIN | /admin/work/departments | path id * | — | ApiResponseDepartment
PUT | /api/admin/departments/{id} | ADMIN | /admin/work/departments | path id * | application/json DepartmentRequest | ApiResponseDepartment
DELETE | /api/admin/departments/{id} | ADMIN | /admin/work/departments | path id * | — | ApiResponseVoid
GET | /api/admin/evaluation-rubrics | ADMIN | /admin/work/evaluation-rubrics | — | — | ApiResponseListEvaluationRubricConfigResponse
GET | /api/admin/evaluation-rubrics/{trainerType} | ADMIN | /admin/work/evaluation-rubrics | path trainerType * | — | ApiResponseEvaluationRubricConfigResponse
PUT | /api/admin/evaluation-rubrics/{trainerType} | ADMIN | /admin/work/evaluation-rubrics | path trainerType * | application/json UpdateEvaluationRubricRequest | ApiResponseEvaluationRubricConfigResponse
POST | /api/admin/notifications | ADMIN | /admin/work/announcements + /admin/notifications | — | application/json ComposeNotificationRequest | ApiResponseVoid
GET | /api/admin/options/applications | ADMIN | /admin/work/readiness | query studentId * | — | ApiResponseListNamedChoice
GET | /api/admin/placements/analytics | ADMIN | /admin/work/placement-analytics + /admin/placement-analytics | — | — | ApiResponseAdminPlacementDashboardResponse
GET | /api/admin/placements/analytics/export/excel | ADMIN | /admin/work/placement-analytics + /admin/placement-analytics | — | — | {"type":"string","format":"byte"}
GET | /api/admin/placements/analytics/export/pdf | ADMIN | /admin/work/placement-analytics + /admin/placement-analytics | — | — | {"type":"string","format":"byte"}
GET | /api/admin/reports | ADMIN | /admin/work/reports | query query | — | ApiResponseListReportInfo
GET | /api/admin/reports/summary | ADMIN | /admin/work/reports | — | — | ApiResponseAdminDashboardStats
GET | /api/admin/reports/users/export | ADMIN | /admin/work/reports | — | — | {"type":"string","format":"byte"}
GET | /api/admin/reports/users/export/pdf | ADMIN | /admin/work/reports | — | — | {"type":"string","format":"byte"}
GET | /api/admin/users | ADMIN | /admin/work/users + /admin/students | query query, query role, query page, query size | — | ApiResponsePagedResponseUserResponse
POST | /api/admin/users | ADMIN | /admin/work/users + /admin/students | — | application/json CreateUserRequest | ApiResponseUserResponse
POST | /api/admin/users/bulk-import | ADMIN | /admin/work/users + /admin/students | — | multipart/form-data {"type":"object","properties":{"file":{"type":"string","format":"binary"}},"required":["file"]} | ApiResponseBulkImportResult
GET | /api/admin/users/{id} | ADMIN | /admin/work/users + /admin/students | path id * | — | ApiResponseUserResponse
PUT | /api/admin/users/{id} | ADMIN | /admin/work/users + /admin/students | path id * | application/json UpdateUserRequest | ApiResponseUserResponse
PATCH | /api/admin/users/{id}/activate | ADMIN | /admin/work/users + /admin/students | path id * | — | ApiResponseUserResponse
PATCH | /api/admin/users/{id}/deactivate | ADMIN | /admin/work/users + /admin/students | path id * | — | ApiResponseUserResponse
POST | /api/admin/users/{id}/reset-password | ADMIN | /admin/work/users + /admin/students | path id * | — | ApiResponseVoid
POST | /api/auth/forgot-password | Public | /login | — | application/json ForgotPasswordRequest | ApiResponseVoid
POST | /api/auth/login | Public | /login | — | application/json LoginRequest | ApiResponseVoid
POST | /api/auth/logout | Public | Account menu | — | — | ApiResponseVoid
POST | /api/auth/reset-password | Public | /login | — | application/json ResetPasswordRequest | ApiResponseVoid
POST | /api/auth/verify-login-otp | Public | /login | — | application/json VerifyOtpRequest | ApiResponseAuthResponse
GET | /api/health | Public | /health | — | — | ApiResponseMapStringString
GET | /api/hr/applications | HR | /hr/work/applications | query companyId, query departmentId, query placementId, query status, query page, query size | — | ApiResponsePagedResponsePlacementApplicationResponse
GET | /api/hr/applications/{id} | HR | /hr/work/applications | path id * | — | ApiResponsePlacementApplicationResponse
POST | /api/hr/applications/{id}/interview-rounds | HR | /hr/work/applications | path id * | application/json ScheduleInterviewRequest | ApiResponsePlacementApplicationResponse
PATCH | /api/hr/applications/{id}/interview-rounds/{roundNumber}/cancel | HR | /hr/work/applications | path id *, path roundNumber * | application/json RejectApplicationRequest | ApiResponsePlacementApplicationResponse
PUT | /api/hr/applications/{id}/interview-rounds/{roundNumber}/reschedule | HR | /hr/work/applications | path id *, path roundNumber * | application/json RescheduleInterviewRequest | ApiResponsePlacementApplicationResponse
PATCH | /api/hr/applications/{id}/interview-rounds/{roundNumber}/result | HR | /hr/work/applications | path id *, path roundNumber * | application/json UpdateInterviewResultRequest | ApiResponsePlacementApplicationResponse
PATCH | /api/hr/applications/{id}/not-select | HR | /hr/work/applications | path id * | application/json RejectApplicationRequest | ApiResponsePlacementApplicationResponse
PATCH | /api/hr/applications/{id}/reject | HR | /hr/work/applications | path id * | application/json RejectApplicationRequest | ApiResponsePlacementApplicationResponse
PATCH | /api/hr/applications/{id}/select | HR | /hr/work/applications | path id * | — | ApiResponsePlacementApplicationResponse
PATCH | /api/hr/applications/{id}/shortlist | HR | /hr/work/applications | path id * | — | ApiResponsePlacementApplicationResponse
GET | /api/hr/companies | HR | /hr/work/companies | query query, query active, query page, query size | — | ApiResponsePagedResponseCompanyResponse
POST | /api/hr/companies | HR | /hr/work/companies | — | application/json CreateCompanyRequest | ApiResponseCompanyResponse
GET | /api/hr/companies/{id} | HR | /hr/work/companies | path id * | — | ApiResponseCompanyResponse
PUT | /api/hr/companies/{id} | HR | /hr/work/companies | path id * | application/json UpdateCompanyRequest | ApiResponseCompanyResponse
PATCH | /api/hr/companies/{id}/activate | HR | /hr/work/companies | path id * | — | ApiResponseCompanyResponse
PATCH | /api/hr/companies/{id}/deactivate | HR | /hr/work/companies | path id * | — | ApiResponseCompanyResponse
POST | /api/hr/companies/{id}/logo | HR | /hr/work/companies | path id * | multipart/form-data {"type":"object","properties":{"file":{"type":"string","format":"binary"}},"required":["file"]} | ApiResponseCompanyResponse
GET | /api/hr/dashboard/placements | HR | /dashboard | — | — | ApiResponseHrDashboardResponse
GET | /api/hr/options/departments | HR | /hr/work/applications | — | — | ApiResponseListNamedChoice
GET | /api/hr/placements | HR | /hr/work/placements | query status, query type, query page, query size | — | ApiResponsePagedResponsePlacementResponse
POST | /api/hr/placements | HR | /hr/work/placements | — | application/json CreatePlacementRequest | ApiResponsePlacementResponse
GET | /api/hr/placements/{id} | HR | /hr/work/placements | path id * | — | ApiResponsePlacementResponse
PUT | /api/hr/placements/{id} | HR | /hr/work/placements | path id * | application/json UpdatePlacementRequest | ApiResponsePlacementResponse
PATCH | /api/hr/placements/{id}/close | HR | /hr/work/placements | path id * | — | ApiResponsePlacementResponse
POST | /api/hr/placements/{id}/pdf | HR | /hr/work/placements | path id * | multipart/form-data {"type":"object","properties":{"file":{"type":"string","format":"binary"}},"required":["file"]} | ApiResponsePlacementResponse
PATCH | /api/hr/placements/{id}/publish | HR | /hr/work/placements | path id * | — | ApiResponsePlacementResponse
GET | /api/notifications/me | ADMIN, TRAINER, STUDENT, HR | /work/notifications | query page, query size | — | ApiResponsePagedResponseNotification
PATCH | /api/notifications/{id}/read | ADMIN, TRAINER, STUDENT, HR | /work/notifications | path id * | — | ApiResponseVoid
GET | /api/profile | ADMIN, TRAINER, STUDENT, HR | /profile | — | — | ApiResponseUserResponse
PUT | /api/profile | ADMIN, TRAINER, STUDENT, HR | /profile | — | application/json UpdateProfileRequest | ApiResponseUserResponse
POST | /api/profile/change-password | ADMIN, TRAINER, STUDENT, HR | /settings | — | application/json ChangePasswordRequest | ApiResponseVoid
POST | /api/push/subscribe | ADMIN, TRAINER, STUDENT, HR | /settings | — | application/json SubscribeRequest | ApiResponseVoid
DELETE | /api/push/unsubscribe | ADMIN, TRAINER, STUDENT, HR | /settings | query endpoint * | — | ApiResponseVoid
PUT | /api/readiness/applications/{id}/outcome | ADMIN, HR | /work/readiness | path id * | application/json Outcome | ApiResponseOutcome
GET | /api/readiness/batches | ADMIN | /work/readiness | — | — | ApiResponseObject
POST | /api/readiness/certificates | ADMIN | /work/readiness | — | application/json Completion | ApiResponseObject
POST | /api/readiness/certificates/{code}/revoke | ADMIN | /work/readiness | path code * | — | ApiResponseObject
POST | /api/readiness/english | ADMIN, TRAINER | /work/readiness | — | application/json Review | ApiResponseObject
GET | /api/readiness/placements | ADMIN, HR | /work/readiness | — | — | ApiResponseObject
POST | /api/readiness/placements/recruitment-insights | HR, ADMIN | /work/readiness | — | — | ApiResponseAdvice
POST | /api/readiness/placements/{id}/practice-plan | STUDENT | /work/readiness | path id * | — | ApiResponsePlan
PUT | /api/readiness/students/{id}/admission | ADMIN | /work/readiness | path id * | application/json Admission | ApiResponseObject
GET | /api/readiness/students/{id}/english | ADMIN, STUDENT, TRAINER | /work/readiness | path id *, query batchId * | — | ApiResponseObject
GET | /api/readiness/students/{id}/timeline | ADMIN, STUDENT | /work/readiness | path id * | — | ApiResponseObject
GET | /api/readiness/verify/{code} | Public | /verify | path code * | — | ApiResponseObject
GET | /api/student/assessments | STUDENT | /student/work/assessments | — | — | ApiResponseListAssessment
POST | /api/student/assessments/{id}/complete | STUDENT | /student/work/assessments | path id * | — | ApiResponseAssessmentSession
POST | /api/student/assessments/{id}/navigate | STUDENT | /student/work/assessments | path id * | application/json NavigateRequest | ApiResponseAssessmentSession
GET | /api/student/assessments/{id}/questions/{questionId} | STUDENT | /student/work/assessments | path id *, path questionId * | — | ApiResponseQuestionStudentView
POST | /api/student/assessments/{id}/questions/{questionId}/draft | STUDENT | /student/work/assessments | path id *, path questionId * | application/json SaveDraftRequest | ApiResponseVoid
POST | /api/student/assessments/{id}/questions/{questionId}/run | STUDENT | /student/work/assessments | path id *, path questionId * | application/json RunCodeRequest | ApiResponseRunCodeResponse
POST | /api/student/assessments/{id}/questions/{questionId}/submit | STUDENT | /student/work/assessments | path id *, path questionId * | application/json SubmitCodeRequest | ApiResponseSubmission
GET | /api/student/assessments/{id}/review | STUDENT | /student/work/assessments | path id * | — | ApiResponseListSubmission
POST | /api/student/assessments/{id}/start | STUDENT | /student/work/assessments | path id * | — | ApiResponseAssessmentSession
POST | /api/student/assessments/{id}/warning | STUDENT | /student/work/assessments | path id * | application/json WarningEventRequest | ApiResponseMapStringObject
GET | /api/student/assignments | STUDENT | /student/work/assignments | — | — | ApiResponseListStudentAssignmentListItemResponse
GET | /api/student/assignments/{id} | STUDENT | /student/work/assignments | path id * | — | ApiResponseStudentAssignmentDetailResponse
GET | /api/student/assignments/{id}/files/{fileId}/download | STUDENT | /student/work/assignments | path id *, path fileId * | — | {"type":"string","format":"binary"}
POST | /api/student/assignments/{id}/submit | STUDENT | /student/work/assignments | path id * | multipart/form-data {"type":"object","properties":{"data":{"type":"string"},"files":{"type":"array","items":{"type":"string","format":"binary"}}},"required":["data"]} | ApiResponseAssignmentSubmissionResponse
GET | /api/student/attendance/monthly | STUDENT | /student/work/attendance | query year *, query month * | — | ApiResponseStudentMonthlyAttendanceResponse
GET | /api/student/attendance/monthly/export | STUDENT | /student/work/attendance | query year *, query month * | — | {"type":"string","format":"byte"}
GET | /api/student/attendance/records | STUDENT | /student/work/attendance | query from *, query to * | — | ApiResponseListAttendanceRecordResponse
GET | /api/student/dashboard/placements | STUDENT | /dashboard | — | — | ApiResponseStudentPlacementDashboardResponse
GET | /api/student/evaluations | STUDENT | /student/work/evaluations | — | — | ApiResponseListStudentEvaluationResponse
GET | /api/student/evaluations/combined | STUDENT | /student/work/evaluations | — | — | ApiResponseCombinedEvaluationResponse
GET | /api/student/options/batches | STUDENT | /student/work/readiness | — | — | ApiResponseListNamedChoice
GET | /api/student/placements | STUDENT | /student/work/placements | query page, query size | — | ApiResponsePagedResponseStudentPlacementResponse
GET | /api/student/placements/applications | STUDENT | /student/work/placements | — | — | ApiResponseListPlacementApplicationResponse
GET | /api/student/placements/{id} | STUDENT | /student/work/placements | path id * | — | ApiResponseStudentPlacementResponse
POST | /api/student/placements/{id}/apply | STUDENT | /student/work/placements | path id * | — | ApiResponsePlacementApplicationResponse
GET | /api/student/placements/{id}/pdf | STUDENT | /student/work/placements | path id * | — | {"type":"string","format":"binary"}
GET | /api/student/quizzes | STUDENT | /student/work/quizzes | — | — | ApiResponseListInstructions
GET | /api/student/quizzes/{id} | STUDENT | /student/work/quizzes | path id * | — | ApiResponseInstructions
POST | /api/student/quizzes/{id}/autosave | STUDENT | /student/work/quizzes | path id * | application/json AutoSaveRequest | ApiResponseVoid
POST | /api/student/quizzes/{id}/start | STUDENT | /student/work/quizzes | path id * | — | ApiResponseListStudentQuestionView
POST | /api/student/quizzes/{id}/submit | STUDENT | /student/work/quizzes | path id * | application/json SubmitQuizRequest | ApiResponseQuizResult
POST | /api/student/quizzes/{id}/violation | STUDENT | /student/work/quizzes | path id * | application/json ViolationRequest | ApiResponseMapStringObject
GET | /api/student/results | STUDENT | /student/work/results | — | — | ApiResponseListQuizResult
GET | /api/student/resume | STUDENT | /student/work/resume | — | — | ApiResponseResume
POST | /api/student/resume | STUDENT | /student/work/resume | — | multipart/form-data {"type":"object","properties":{"file":{"type":"string","format":"binary"}},"required":["file"]} | ApiResponseResume
GET | /api/student/study-materials | STUDENT | /student/work/study-materials | — | — | ApiResponseListStudyMaterialResponse
GET | /api/student/study-materials/{id} | STUDENT | /student/work/study-materials | path id * | — | ApiResponseStudyMaterialResponse
GET | /api/student/study-materials/{id}/files/{fileId}/download | STUDENT | /student/work/study-materials | path id *, path fileId * | — | {"type":"string","format":"binary"}
GET | /api/trainer/assessments | TRAINER | /trainer/work/assessments | query page, query size | — | ApiResponsePagedResponseAssessment
POST | /api/trainer/assessments | TRAINER | /trainer/work/assessments | — | application/json CreateAssessmentRequest | ApiResponseAssessment
POST | /api/trainer/assessments/questions/generate | TRAINER | /trainer/work/assessments | — | application/json GenerateQuestionsRequest | ApiResponseListCreateQuestionRequest
GET | /api/trainer/assessments/questions/{questionId}/test-cases | TRAINER | /trainer/work/assessments | path questionId * | — | ApiResponseListTestCase
GET | /api/trainer/assessments/{id} | TRAINER | /trainer/work/assessments | path id * | — | ApiResponseAssessment
PUT | /api/trainer/assessments/{id} | TRAINER | /trainer/work/assessments | path id * | application/json UpdateAssessmentRequest | ApiResponseAssessment
DELETE | /api/trainer/assessments/{id} | TRAINER | /trainer/work/assessments | path id * | — | ApiResponseVoid
GET | /api/trainer/assessments/{id}/analytics | TRAINER | /trainer/work/assessments | path id * | — | ApiResponseTrainerAnalyticsResponse
POST | /api/trainer/assessments/{id}/archive | TRAINER | /trainer/work/assessments | path id * | — | ApiResponseAssessment
POST | /api/trainer/assessments/{id}/duplicate | TRAINER | /trainer/work/assessments | path id * | — | ApiResponseAssessment
POST | /api/trainer/assessments/{id}/publish | TRAINER | /trainer/work/assessments | path id * | — | ApiResponseAssessment
GET | /api/trainer/assessments/{id}/questions | TRAINER | /trainer/work/assessments | path id * | — | ApiResponseListCodingQuestion
POST | /api/trainer/assessments/{id}/questions | TRAINER | /trainer/work/assessments | path id * | application/json CreateQuestionRequest | ApiResponseCodingQuestion
POST | /api/trainer/assessments/{id}/questions/ai | TRAINER | /trainer/work/assessments | path id * | application/json {"type":"array","items":{"$ref":"#/components/schemas/CreateQuestionRequest"}} | ApiResponseListCodingQuestion
PUT | /api/trainer/assessments/{id}/questions/{questionId} | TRAINER | /trainer/work/assessments | path id *, path questionId * | application/json CreateQuestionRequest | ApiResponseCodingQuestion
DELETE | /api/trainer/assessments/{id}/questions/{questionId} | TRAINER | /trainer/work/assessments | path id *, path questionId * | — | ApiResponseVoid
POST | /api/trainer/assessments/{id}/questions/{questionId}/regenerate | TRAINER | /trainer/work/assessments | path id *, path questionId * | application/json GenerateQuestionsRequest | ApiResponseCodingQuestion
GET | /api/trainer/assessments/{id}/sessions | TRAINER | /trainer/work/assessments | path id * | — | ApiResponseListAssessmentSession
GET | /api/trainer/assessments/{id}/submissions | TRAINER | /trainer/work/assessments | path id * | — | ApiResponseListSubmission
GET | /api/trainer/assignments | TRAINER | /trainer/work/assignments | query search, query courseId, query batchId, query skillType, query difficultyLevel, query status, query page, query size | — | ApiResponsePagedResponseAssignmentSummaryResponse
POST | /api/trainer/assignments | TRAINER | /trainer/work/assignments | — | multipart/form-data {"type":"object","properties":{"data":{"type":"string"},"files":{"type":"array","items":{"type":"string","format":"binary"}}},"required":["data"]} | ApiResponseAssignmentResponse
POST | /api/trainer/assignments/generate-ai | TRAINER | /trainer/work/assignments | — | application/json GenerateAssignmentRequest | ApiResponseAssignmentResponse
GET | /api/trainer/assignments/{id} | TRAINER | /trainer/work/assignments | path id * | — | ApiResponseAssignmentResponse
PUT | /api/trainer/assignments/{id} | TRAINER | /trainer/work/assignments | path id * | multipart/form-data {"type":"object","properties":{"data":{"type":"string"},"files":{"type":"array","items":{"type":"string","format":"binary"}}},"required":["data"]} | ApiResponseAssignmentResponse
DELETE | /api/trainer/assignments/{id} | TRAINER | /trainer/work/assignments | path id * | — | ApiResponseVoid
PATCH | /api/trainer/assignments/{id}/close | TRAINER | /trainer/work/assignments | path id * | — | ApiResponseAssignmentResponse
DELETE | /api/trainer/assignments/{id}/files/{fileId} | TRAINER | /trainer/work/assignments | path id *, path fileId * | — | ApiResponseAssignmentResponse
GET | /api/trainer/assignments/{id}/files/{fileId}/download | TRAINER | /trainer/work/assignments | path id *, path fileId * | — | {"type":"string","format":"binary"}
PATCH | /api/trainer/assignments/{id}/publish | TRAINER | /trainer/work/assignments | path id * | — | ApiResponseAssignmentResponse
PATCH | /api/trainer/assignments/{id}/schedule | TRAINER | /trainer/work/assignments | path id * | application/json ScheduleAssignmentRequest | ApiResponseAssignmentResponse
GET | /api/trainer/assignments/{id}/submissions | TRAINER | /trainer/work/assignments | path id * | — | ApiResponseListAssignmentSubmissionResponse
GET | /api/trainer/assignments/{id}/submissions/{studentId} | TRAINER | /trainer/work/assignments | path id *, path studentId * | — | ApiResponseAssignmentSubmissionResponse
POST | /api/trainer/assignments/{id}/submissions/{studentId}/feedback | TRAINER | /trainer/work/assignments | path id *, path studentId * | application/json GradeSubmissionRequest | ApiResponseAssignmentSubmissionResponse
GET | /api/trainer/assignments/{id}/submissions/{studentId}/files/{fileId}/download | TRAINER | /trainer/work/assignments | path id *, path studentId *, path fileId * | — | {"type":"string","format":"binary"}
GET | /api/trainer/attendance/batches/{batchId}/students | TRAINER | /trainer/work/attendance | path batchId *, query date * | — | ApiResponseListStudentForMarkingResponse
GET | /api/trainer/attendance/batches/{batchId}/students/search | TRAINER | /trainer/work/attendance | path batchId *, query date *, query query * | — | ApiResponseListStudentForMarkingResponse
GET | /api/trainer/attendance/batches/{batchId}/summary/daily | TRAINER | /trainer/work/attendance | path batchId *, query date * | — | ApiResponseDailyAttendanceSummaryResponse
GET | /api/trainer/attendance/batches/{batchId}/summary/monthly | TRAINER | /trainer/work/attendance | path batchId *, query year *, query month * | — | ApiResponseMonthlyBatchAttendanceResponse
PUT | /api/trainer/attendance/edit | TRAINER | /trainer/work/attendance | — | application/json MarkAttendanceRequest | ApiResponseVoid
POST | /api/trainer/attendance/mark | TRAINER | /trainer/work/attendance | — | application/json MarkAttendanceRequest | ApiResponseVoid
GET | /api/trainer/batches/mine | TRAINER | /trainer/work/batches | — | — | ApiResponseListTrainerBatchSummaryResponse
GET | /api/trainer/batches/stats | TRAINER | /trainer/work/batches + /trainer/dashboard | — | — | ApiResponseTrainerDashboardStats
GET | /api/trainer/courses | TRAINER | /trainer/work/courses | — | — | ApiResponseListCourseOptionResponse
GET | /api/trainer/mock-interviews | TRAINER | /trainer/work/mock-interviews | query batchId, query studentId, query interviewType, query status, query scheduledFrom, query scheduledTo, query page, query size | — | ApiResponsePagedResponseMockInterviewResponse
POST | /api/trainer/mock-interviews | TRAINER | /trainer/work/mock-interviews | — | application/json CreateMockInterviewRequest | ApiResponseListMockInterviewResponse
GET | /api/trainer/mock-interviews/analytics | TRAINER | /trainer/work/mock-interviews | query batchId, query studentId | — | ApiResponseMockInterviewAnalyticsResponse
GET | /api/trainer/mock-interviews/{id} | TRAINER | /trainer/work/mock-interviews | path id * | — | ApiResponseMockInterviewResponse
PATCH | /api/trainer/mock-interviews/{id}/cancel | TRAINER | /trainer/work/mock-interviews | path id * | application/json CancelMockInterviewRequest | ApiResponseMockInterviewResponse
PATCH | /api/trainer/mock-interviews/{id}/conducted | TRAINER | /trainer/work/mock-interviews | path id * | — | ApiResponseMockInterviewResponse
POST | /api/trainer/mock-interviews/{id}/evaluation | TRAINER | /trainer/work/mock-interviews | path id * | application/json MockInterviewEvaluationRequest | ApiResponseMockInterviewResponse
PATCH | /api/trainer/mock-interviews/{id}/publish | TRAINER | /trainer/work/mock-interviews | path id * | — | ApiResponseMockInterviewResponse
PUT | /api/trainer/mock-interviews/{id}/reschedule | TRAINER | /trainer/work/mock-interviews | path id * | application/json RescheduleMockInterviewRequest | ApiResponseMockInterviewResponse
GET | /api/trainer/quizzes | TRAINER | /trainer/work/quizzes | query page, query size | — | ApiResponsePagedResponseQuiz
POST | /api/trainer/quizzes/generate | TRAINER | /trainer/work/quizzes | — | application/json GenerateQuizRequest | ApiResponseQuiz
GET | /api/trainer/quizzes/{id} | TRAINER | /trainer/work/quizzes | path id * | — | ApiResponseQuiz
PUT | /api/trainer/quizzes/{id} | TRAINER | /trainer/work/quizzes | path id * | application/json UpdateQuizRequest | ApiResponseQuiz
DELETE | /api/trainer/quizzes/{id} | TRAINER | /trainer/work/quizzes | path id * | — | ApiResponseVoid
GET | /api/trainer/quizzes/{id}/analytics | TRAINER | /trainer/work/quizzes | path id * | — | ApiResponseQuizAnalyticsResponse
POST | /api/trainer/quizzes/{id}/publish | TRAINER | /trainer/work/quizzes | path id * | — | ApiResponseQuiz
POST | /api/trainer/quizzes/{id}/questions | TRAINER | /trainer/work/quizzes | path id * | application/json AddQuestionRequest | ApiResponseQuiz
PUT | /api/trainer/quizzes/{id}/questions/{order} | TRAINER | /trainer/work/quizzes | path id *, path order * | application/json EditQuestionRequest | ApiResponseQuiz
DELETE | /api/trainer/quizzes/{id}/questions/{order} | TRAINER | /trainer/work/quizzes | path id *, path order * | — | ApiResponseQuiz
POST | /api/trainer/quizzes/{id}/questions/{order}/regenerate | TRAINER | /trainer/work/quizzes | path id *, path order * | application/json RegenerateQuestionRequest | ApiResponseQuiz
POST | /api/trainer/quizzes/{id}/regenerate | TRAINER | /trainer/work/quizzes | path id * | — | ApiResponseQuiz
GET | /api/trainer/quizzes/{id}/results | TRAINER | /trainer/work/quizzes | path id * | — | ApiResponseListQuizResult
GET | /api/trainer/resumes | TRAINER | /trainer/work/resumes | query status | — | ApiResponseListResume
POST | /api/trainer/resumes/auto-review-all | TRAINER | /trainer/work/resumes | query refresh | — | ApiResponseListAutoReviewResult
GET | /api/trainer/student-evaluations/batch/{batchId} | TRAINER | /trainer/work/student-evaluations | path batchId * | — | ApiResponseBatchEvaluationOverviewResponse
GET | /api/trainer/student-evaluations/combined/{studentId} | TRAINER | /trainer/work/student-evaluations | path studentId * | — | ApiResponseCombinedEvaluationResponse
GET | /api/trainer/student-evaluations/metrics/{studentId} | TRAINER | /trainer/work/student-evaluations | path studentId * | — | ApiResponseEvaluationMetricsResponse
GET | /api/trainer/student-evaluations/rubric | TRAINER | /trainer/work/student-evaluations | — | — | ApiResponseEvaluationRubricResponse
GET | /api/trainer/student-evaluations/student/{studentId} | TRAINER | /trainer/work/student-evaluations | path studentId * | — | ApiResponseListStudentEvaluationResponse
GET | /api/trainer/student-evaluations/{id} | TRAINER | /trainer/work/student-evaluations | path id * | — | ApiResponseStudentEvaluationResponse
PUT | /api/trainer/student-evaluations/{id} | TRAINER | /trainer/work/student-evaluations | path id * | application/json UpdateEvaluationRequest | ApiResponseStudentEvaluationResponse
GET | /api/trainer/student-evaluations/{id}/export/excel | TRAINER | /trainer/work/student-evaluations | path id * | — | {"type":"string","format":"byte"}
GET | /api/trainer/student-evaluations/{id}/export/pdf | TRAINER | /trainer/work/student-evaluations | path id * | — | {"type":"string","format":"byte"}
POST | /api/trainer/student-evaluations/{studentId} | TRAINER | /trainer/work/student-evaluations | path studentId * | application/json SubmitEvaluationRequest | ApiResponseStudentEvaluationResponse
GET | /api/trainer/students/{studentId}/resume | TRAINER | /trainer/work/resumes | path studentId * | — | ApiResponseResume
GET | /api/trainer/students/{studentId}/resume/analyze | TRAINER | /trainer/work/resumes | path studentId *, query refresh | — | ApiResponseResumeAiAnalysis
POST | /api/trainer/students/{studentId}/resume/auto-review | TRAINER | /trainer/work/resumes | path studentId *, query refresh | — | ApiResponseAutoReviewResult
GET | /api/trainer/students/{studentId}/resume/file | TRAINER | /trainer/work/resumes | path studentId * | — | {"type":"string","format":"binary"}
POST | /api/trainer/students/{studentId}/resume/review | TRAINER | /trainer/work/resumes | path studentId * | application/json ReviewResumeRequest | ApiResponseResume
GET | /api/trainer/study-materials | TRAINER | /trainer/work/study-materials | query search, query courseId, query batchId, query skillType, query difficultyLevel, query contentType, query status, query page, query size | — | ApiResponsePagedResponseStudyMaterialResponse
POST | /api/trainer/study-materials | TRAINER | /trainer/work/study-materials | — | multipart/form-data {"type":"object","properties":{"data":{"type":"string"},"files":{"type":"array","items":{"type":"string","format":"binary"}}},"required":["data"]} | ApiResponseStudyMaterialResponse
POST | /api/trainer/study-materials/test | TRAINER | /trainer/work/study-materials | — | multipart/form-data {"type":"object","properties":{"data":{"type":"string"},"files":{"type":"string","format":"binary"}},"required":["data"]} | {"type":"string"}
GET | /api/trainer/study-materials/{id} | TRAINER | /trainer/work/study-materials | path id * | — | ApiResponseStudyMaterialResponse
PUT | /api/trainer/study-materials/{id} | TRAINER | /trainer/work/study-materials | path id * | multipart/form-data {"type":"object","properties":{"data":{"$ref":"#/components/schemas/StudyMaterialRequest"},"files":{"type":"array","items":{"type":"string","format":"binary"}}},"required":["data"]} | ApiResponseStudyMaterialResponse
DELETE | /api/trainer/study-materials/{id} | TRAINER | /trainer/work/study-materials | path id * | — | ApiResponseVoid
DELETE | /api/trainer/study-materials/{id}/files/{fileId} | TRAINER | /trainer/work/study-materials | path id *, path fileId * | — | ApiResponseStudyMaterialResponse
GET | /api/trainer/study-materials/{id}/files/{fileId}/download | TRAINER | /trainer/work/study-materials | path id *, path fileId * | — | {"type":"string","format":"binary"}
PATCH | /api/trainer/study-materials/{id}/publish | TRAINER | /trainer/work/study-materials | path id * | — | ApiResponseStudyMaterialResponse
PATCH | /api/trainer/study-materials/{id}/schedule | TRAINER | /trainer/work/study-materials | path id * | application/json SchedulePublishRequest | ApiResponseStudyMaterialResponse
PATCH | /api/trainer/study-materials/{id}/unpublish | TRAINER | /trainer/work/study-materials | path id * | — | ApiResponseStudyMaterialResponse
