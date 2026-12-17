package com.example.person;

import java.util.List;
import java.util.ArrayList;
import javax.ws.rs.GET;
import javax.ws.rs.Path;
import javax.ws.rs.Produces;
import javax.ws.rs.core.MediaType;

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

    /**
     * Fetches stuff with annotations.
     */
    @GET
    @Produces(MediaType.APPLICATION_JSON)
    @Path("/get-stuff")
    public String getStuff() {
        return "stuff";
    }

    public void doSomething() {
    }
}
