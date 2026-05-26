package com.okli.user_service.entity.enums;

public enum TypeCounterparty {

    INDIVIDUALS("Физическое лицо"),
    LEGAL("Юридическое лицо");

    private final String displayName;

    TypeCounterparty(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
