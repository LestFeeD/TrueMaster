package com.okli.user_service.entity.enums;

public enum PostUser {

    SENIOR_MASTER("Старший мастер"),
    ADMINISTRATOR("Администратор"),
    MASTER("Мастер"),
    MANAGER("Менеджер");

    private final String label;

    PostUser(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }

}