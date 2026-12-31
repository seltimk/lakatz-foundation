import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "./index.js";
describe("Christo API", () => {
    it("reports a healthy status", async () => {
        const response = await request(app).get("/api/health");
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
    });
    it("rejects protected profile access without a token", async () => {
        const response = await request(app).get("/api/auth/me");
        expect(response.status).toBe(401);
    });
    it("registers profile updates as a protected endpoint", async () => {
        const response = await request(app).patch("/api/auth/profile").send({ name: "Updated Name" });
        expect(response.status).toBe(401);
    });
    it("rejects unauthorised community mutations", async () => {
        const response = await request(app).post("/api/community/follow").send({ resourceType: "artist", resourceId: "artist-1" });
        expect(response.status).toBe(401);
    });
    it("rejects unauthorised community reactions", async () => {
        const response = await request(app).get("/api/community/reactions?resourceType=song&resourceId=song-1");
        expect(response.status).toBe(401);
    });
    it("rejects unauthorised church dashboard access", async () => {
        const response = await request(app).get("/api/churches/mine");
        expect(response.status).toBe(401);
    });
    it("rejects unauthorised master administration access", async () => {
        const response = await request(app).get("/api/admin/overview");
        expect(response.status).toBe(401);
    });
});
