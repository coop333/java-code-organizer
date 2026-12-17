package com.example;

public class AlreadyOrganized {

    private static final int MAX_AGE = 150;

    private int age;

    private String name;

    protected String nickname;

    public static final String DEFAULT_NAME = "unknown";

    static int counter;

    public AlreadyOrganized() {
    }

    public AlreadyOrganized(String name) {
        this.name = name;
    }

    public int getAge() {
        return age;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public static void resetCounter() {
    }

    public void doSomething() {
    }

    protected void onInit() {
    }

    void packageMethod() {
    }

    private void validate() {
    }
}
