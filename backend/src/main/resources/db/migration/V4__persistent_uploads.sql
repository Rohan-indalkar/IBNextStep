CREATE TABLE upload_chunks (
    file_path VARCHAR(512) NOT NULL,
    part_no INT NOT NULL,
    payload MEDIUMBLOB NOT NULL,
    PRIMARY KEY (file_path, part_no)
) ENGINE=InnoDB;
