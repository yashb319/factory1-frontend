// Set FACTORY_MEMBERSHIP_FIXTURE to an isolated local properties fixture to run.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createAppStore } from "@/lib/store";
import { authApi } from "../authApi";
import { membershipApi } from "../membershipApi";
import { setCredentials } from "../authSlice";
import { replaceSession } from "../sessionTransitions";

const fixturePath = process.env.FACTORY_MEMBERSHIP_FIXTURE;

describe.skipIf(!fixturePath)("live membership contract", () => {
  it("logs in, switches company, accepts an invitation and switches again", async () => {
    const values = Object.fromEntries(readFileSync(fixturePath!, "utf8").split(/\r?\n/).flatMap((line) => {
      const separator = line.indexOf("=");
      return separator < 0 ? [] : [[line.slice(0, separator), line.slice(separator + 1)]];
    }));
    const store = createAppStore();
    const login = await store.dispatch(authApi.endpoints.login.initiate({ email: values.email, password: values.password })).unwrap();
    store.dispatch(setCredentials(login));
    const memberships = await store.dispatch(membershipApi.endpoints.getMemberships.initiate()).unwrap();
    expect(memberships.some((item) => item.organizationId === values.homeOrganizationId)).toBe(true);
    expect(memberships.some((item) => item.organizationId === values.otherOrganizationId && item.role === "FINANCE")).toBe(true);
    const switched = await store.dispatch(membershipApi.endpoints.switchMembership.initiate(values.otherOrganizationId)).unwrap();
    expect(switched.user.organizationId === values.otherOrganizationId && switched.user.role === "FINANCE").toBe(true);
    expect(await store.dispatch(replaceSession(switched, store.getState().auth.sessionRevision))).toBe(true);
    const accepted = await store.dispatch(membershipApi.endpoints.acceptMembership.initiate({ token: values.invitationToken, employee: false })).unwrap();
    expect(accepted.data.organizationId === values.invitedOrganizationId && accepted.data.role === "ADMIN").toBe(true);
    const invited = await store.dispatch(membershipApi.endpoints.switchMembership.initiate(values.invitedOrganizationId)).unwrap();
    expect(invited.user.organizationId === values.invitedOrganizationId && invited.user.role === "ADMIN").toBe(true);
  });
});
