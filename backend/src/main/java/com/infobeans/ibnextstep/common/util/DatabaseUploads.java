package com.infobeans.ibnextstep.common.util;

import com.infobeans.ibnextstep.common.exception.BadRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.AbstractResource;
import org.springframework.core.io.Resource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.ByteArrayInputStream;


@Service
@RequiredArgsConstructor
public class DatabaseUploads {
    private static final int PART_SIZE = 512 * 1024;
    private final JdbcTemplate jdbc;

    @Transactional
    public String store(String path, MultipartFile file) {
        try (InputStream input = file.getInputStream()) {
            int part = 0;
            long size = 0;
            for (byte[] block; (block = input.readNBytes(PART_SIZE)).length > 0; ) {
                jdbc.update("INSERT INTO upload_chunks (file_path, part_no, payload) VALUES (?, ?, ?)",
                        path, part++, block);
                size += block.length;
            }
            if (size == 0 || size != file.getSize()) throw new BadRequestException("Incomplete upload");
            return path;
        } catch (IOException ex) {
            throw new BadRequestException("Unable to read upload");
        }
    }

    public Resource load(String path) {
        Long size = jdbc.queryForObject(
                "SELECT SUM(OCTET_LENGTH(payload)) FROM upload_chunks WHERE file_path = ?", Long.class, path);
        if (size == null) throw new BadRequestException("File not found");
        int parts = Math.toIntExact((size + PART_SIZE - 1) / PART_SIZE);
        return new AbstractResource() {
            @Override public String getDescription() { return "Stored upload"; }
            @Override public String getFilename() { return path.substring(path.lastIndexOf('/') + 1); }
            @Override public long contentLength() { return size; }
            @Override public boolean exists() { return true; }

            @Override public InputStream getInputStream() {
                // Fetch one block at a time, including when Spring reopens a download.
                return new InputStream() {
                    private int next = 0;
                    private ByteArrayInputStream block = new ByteArrayInputStream(new byte[0]);

                    private boolean availableBlock() {
                        if (block.available() > 0) return true;
                        if (next >= parts) return false;
                        block = new ByteArrayInputStream(jdbc.queryForObject(
                                "SELECT payload FROM upload_chunks WHERE file_path = ? AND part_no = ?",
                                byte[].class, path, next++));
                        return true;
                    }

                    @Override public int read() {
                        return availableBlock() ? block.read() : -1;
                    }

                    @Override public int read(byte[] bytes, int offset, int length) {
                        if (length == 0) return 0;
                        return availableBlock() ? block.read(bytes, offset, length) : -1;
                    }
                };
            }
        };
    }

    public void delete(String path) {
        jdbc.update("DELETE FROM upload_chunks WHERE file_path = ?", path);
    }
}
