import type { BillingOption, OnboardingStepId, RevenueBand, VolumeBand } from "@/lib/types";

export const ONBOARDING_COPY = {
    title: "Set up your company",
    lede: "Three steps get your team posting loads. Every step saves as you finish it, so you can stop and pick up later on any device.",
    stepsLabel: "Onboarding steps",
    stepOf: "Step {current} of {total}",
    steps: {
        company: "Company",
        billing: "Billing and credit",
        team: "Team and facilities",
    } satisfies Record<OnboardingStepId, string>,
    stepStates: {
        done: "saved",
        current: "current step",
        open: "not started",
        locked: "locked",
    },
    lockedReason: "Finish the earlier steps first",
    loading: "Restoring your progress…",
    restored: "Restored your unsaved entries from {age}",
    saving: "Saving…",
    continue: "Save and continue",
    back: "Back",
    saved: "{step} saved",
    lastSaved: "Saved by {name} · {time}",
    quoteMeanwhile: "You can already get quotes while you finish. Posting opens once billing is set up.",
    quoteLink: "Get a quote",
    errors: {
        heading: "Fix these to continue",
        count: "{count} problems",
        load: "We couldn't load your onboarding. Check your connection and try again.",
        retry: "Try again",
        forbidden: "Only your organisation's admin can finish setup. Ask them to complete it. You can keep getting quotes meanwhile.",
        missing: "There's no onboarding for this organisation.",
        save: "That didn't save. Your entries are still here; try again.",
    },
    viewAs: {
        title: "Viewing as support",
        body: "You're viewing {organisation}'s onboarding. Everything is read-only, and payment details can't be entered here.",
    },
    readOnly: "Only an admin can change these details.",
    screening: {
        title: "Review pending",
        body: "We're running a standard compliance review on your company. It's usually done by {time}. You can keep setting up meanwhile; posting opens when the review clears.",
    },
    conflict: {
        title: "{name} saved this step {time}",
        unknown: "Someone else saved this step",
        body: "Your entries are kept. Compare and choose which version to keep.",
        theirs: "Theirs",
        mine: "Yours",
        useTheirs: "Use their version",
        keepMine: "Save my version",
        same: "same",
    },
    done: {
        title: "{organisation} is ready to ship",
        pendingTitle: "Setup saved for {organisation}",
        body: "Your company is active. Post your first load, or invite more of your team from Settings.",
        primary: "Post a load",
        secondary: "Go to the dashboard",
        pendingPost: "Setup is saved. Posting opens as soon as {reason}.",
        reasons: {
            credit: "the credit decision arrives",
            screening: "the compliance review clears",
            method: "your bank account is verified",
        },
    },
} as const;

export const VOLUME_LABELS: Record<VolumeBand, string> = {
    under10: "Fewer than 10 loads a month",
    from10to50: "10 to 50 loads a month",
    from50to200: "50 to 200 loads a month",
    over200: "More than 200 loads a month",
};

export const REVENUE_LABELS: Record<RevenueBand, string> = {
    under1m: "Under $1 million",
    from1to10m: "$1 million to $10 million",
    from10to50m: "$10 million to $50 million",
    over50m: "Over $50 million",
};

export const BILLING_OPTION_LABELS: Record<BillingOption, { label: string; detail: string }> = {
    terms: {
        label: "Pay on terms",
        detail: "Apply for credit. Approved shippers pay invoices net 30.",
    },
    prepay: {
        label: "Prepay by card or bank",
        detail: "Pay before pickup. No credit check, and posting opens right away.",
    },
};
