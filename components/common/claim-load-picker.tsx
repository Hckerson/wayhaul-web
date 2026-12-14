"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import Panel from "@/components/ui/panel";
import { appRoutes } from "@/lib/app-routes";
import { CLAIM_FILING_COPY } from "@/lib/data/claims/filing-copy";
import { queryString } from "@/lib/utils/query-string";

const copy = CLAIM_FILING_COPY.picker;

export default function ClaimLoadPicker() {
    const router = useRouter();
    const [load, setLoad] = useState("");
    const reference = load.trim().toUpperCase();

    return (
        <Panel label={CLAIM_FILING_COPY.title}>
            <form
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    if (reference) router.push(`${appRoutes.newClaim()}${queryString({ load: reference })}`);
                }}
                className="flex flex-wrap items-end gap-2"
            >
                <Field id="claim-load" label={copy.label} hint={copy.hint}>
                    {(control) => <Input {...control} value={load} placeholder={copy.placeholder} onChange={(event) => setLoad(event.target.value)} className="w-48 font-mono" />}
                </Field>
                <Button type="submit" tone="ink" isDisabled={!reference}>
                    {copy.submit}
                </Button>
            </form>
        </Panel>
    );
}
