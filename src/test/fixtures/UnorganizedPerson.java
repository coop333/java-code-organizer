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
@OpenAPIDefinition(
        info = @Info(
                title = "Person",
                version = "1.0",
                description = "Testing reorganization of a class.."
        ),
        tags = {
            @Tag(name = "Stuff", description = "Do stuff.")
        })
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
    @Operation(
        summary = "Get stuff",
        description = "does cool stuff",
        tags = {
            "Stuff section"
        })
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "ok",
            content = @Content(mediaType = "application/json",
                schema = @Schema(implementation = Stuff.class))),
        @ApiResponse(responseCode = "401", description = "Token expired or invalid."),
        @ApiResponse(responseCode = "403", description = "Access not permitted."),
        @ApiResponse(responseCode = "429", description = "Rate limit reached."),
        @ApiResponse(responseCode = "500", description = "Internal server error."),
        @ApiResponse(responseCode = "503", description = "Service unavailable or timeout.")
    })
    public Response getStuff() {
        return "stuff";
    }

    public void doSomething() {
    }
}
