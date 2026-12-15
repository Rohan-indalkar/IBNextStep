alter table users add column admitted_at datetime(6);
create index evaluation_history on student_evaluations(batch_id, student_id, trainer_type, evaluated_at);
create table communication_reviews (
    id bigint primary key auto_increment,
    student_id varchar(64) not null,
    batch_id varchar(64) not null,
    trainer_id varchar(64) not null,
    fluency tinyint not null check (fluency between 1 and 5),
    grammar tinyint not null check (grammar between 1 and 5),
    listening tinyint not null check (listening between 1 and 5),
    pronunciation tinyint not null check (pronunciation between 1 and 5),
    feedback varchar(1000) not null,
    reviewed_at datetime(6) not null default current_timestamp(6),
    index (student_id, reviewed_at),
    index (batch_id, student_id, reviewed_at),
    foreign key (student_id) references users(id),
    foreign key (trainer_id) references users(id),
    foreign key (batch_id) references batches(id)
);

create table certificates (
    code char(36) primary key,
    student_id varchar(64) not null,
    batch_id varchar(64) not null,
    recipient varchar(512) not null,
    program varchar(255) not null,
    issued_by varchar(64) not null,
    issued_at datetime(6) not null default current_timestamp(6),
    revoked_at datetime(6),
    revoked_by varchar(64),
    unique (student_id,batch_id),
    foreign key (student_id) references users(id),
    foreign key (batch_id) references batches(id)
);
