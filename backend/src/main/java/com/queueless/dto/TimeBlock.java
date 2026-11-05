package com.queueless.dto;

/** One booked stretch on a day timeline. left/width are percentages of the visible window. */
public record TimeBlock(double left, double width, String label, boolean mine, boolean pending) {

    /** Tooltip text, included in the JSON as "description". */
    public String getDescription() {
        String who = mine ? "Yours" : "Booked";
        return label + ", " + who + (pending ? " (awaiting approval)" : "");
    }
}
