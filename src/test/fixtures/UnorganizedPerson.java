package com.example.person;

import java.util.List;
import javax.ws.rs.GET;
import javax.ws.rs.Path;
import javax.ws.rs.Produces;
import javax.ws.rs.core.MediaType;

/**
 * Sample person class with members in mixed order.
 */
@OpenAPIDefinition(
        info = @Info(
                title = "Person",
                version = "1.0",
                description = "Testing reorganization of a class.."
        ))
@Path("/v1.0/person")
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

    protected String nickname;

    private int age;

    public static final String DEFAULT_NAME = "unknown";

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

    static int counter;

    /**
     * Fetches stuff with annotations.
     */
    @GET
    @Produces(MediaType.APPLICATION_JSON)
    @Path("/get-stuff")
    @Operation(
        summary = "Get stuff",
        description = "does cool stuff",
        tags = { "Stuff section" })
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "ok")
    })
    public Response getStuff() {
        return "stuff";
    }

    public void doSomething() {
    }

    protected void onInit() {
    }

    private static final int MAX_AGE = 150;

    void packageMethod() {
    }

    public static void resetCounter() {
    }

    private static class NestedHelper {
        void help() {}
    }
}

/**
 * Package-private helper class with mixed members.
 */
class PersonHelper {

    public void setLabel(String label) {
        this.label = label;
    }

    private String label;

    public PersonHelper(String label) {
        this.label = label;
    }

    public PersonHelper() {
    }

    private int priority;

    public String getLabel() {
        return label;
    }

    void reset() {
    }

    private static final String DEFAULT_LABEL = "none";
}

/**
 * Protected top-level class with unorganized members.
 */
protected class PersonValidator {

    public boolean isValid(UnorganizedPerson person) {
        return person != null;
    }

    private String rule;

    protected PersonValidator() {
    }

    public PersonValidator(String rule) {
        this.rule = rule;
    }

    public String getRule() {
        return rule;
    }

    private void loadRules() {
    }

    static int validationCount;
}
