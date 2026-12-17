package com.example.person;

import java.util.List;
import java.util.ArrayList;

/**
 * Sample person class with members in mixed order.
 */
public class UnorganizedPerson {

    public void setName(String name) {
        this.name = name;
    }

    private String name;

    /**
     * Gets the age.
     */
    public int getAge() {
        return age;
    }

    private int age;

    public UnorganizedPerson() {
    }

    public UnorganizedPerson(String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }

    private void validate() {
    }

    public void doSomething() {
    }
}
