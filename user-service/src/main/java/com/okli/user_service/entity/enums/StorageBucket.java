package com.okli.user_service.entity.enums;

public enum StorageBucket {
    TASK("task-files"),
    COUNTERPARTY("counterparty-files"),
    DOCUMENT("documents");

    private final String name;

    StorageBucket(String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }
}
