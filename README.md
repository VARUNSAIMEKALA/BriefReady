# BriefReady

Every project starts with a conversation. BriefReady turns messages into a versioned scope, a working estimate, a proposal and a task board. This is a hackathon build. See [implementation status](IMPLEMENTATION_STATUS.md) before using client data.

## Windows 11 · PowerShell

Install Git and Node.js 24 LTS, then start a fresh PowerShell window. With this checkout on disk, change to the folder containing package.json.

```powershell
cd C:\Projects\BriefReady
node --version
npm.cmd ci
Copy-Item .env.example .env.local
npm.cmd run dev
```

Skip Copy-Item if the file already exists. Blank settings are fine for the local demo. Open http://localhost:3000 and choose **Explore live demo**. The first development compile may take a minute. Stop the server with Ctrl+C. Use npm.cmd run build followed by npm.cmd run start for production locally. The lockfile also supports Linux with Node 24 and npm 11.

## Walkthrough

1. Open Inbox and select Mira. Inspect the original message. In Requirements, inspect the separate exclusion of ordering. The demo has already reviewed the explicit statements.
2. To preserve a first baseline, open Documents, generate a Project Brief, follow Continue to approvals, create a link and open the client review. Approve the scope, then return to the workspace.
3. In Mira’s conversation choose Generate questions, copy or record the reply, then Simulate client reply and Import & analyse. No external messages leave the app.
4. Inspect Scope. Reject or accept the ordering reversal. In Requirements review the launch date, contact details and menu ownership. Edit module hours. Open Estimation, adjust costs, and compare alternatives in Project Simulator.
5. Regenerate the document, export PDF, DOCX or Markdown, and share the new draft. Tasks → Generate tasks uses the latest approved baseline. Check History for the progression. Settings → Reset demo replaces the sample workspace.
6. Start your own case from New project. Use fictional messages. Demo persistence needs a writable local disk and the same browser cookie. Share links work only while the server is reachable.

See [testing](TESTING.md), [deployment](DEPLOYMENT.md), [integration setup](INTEGRATIONS.md), [architecture](DATABASE_SCHEMA.md), [security](SECURITY.md), [API](API_DOCUMENTATION.md) and [AI boundaries](AI_ARCHITECTURE.md). The original brief is in PROJECT_SPECIFICATION.md. The supplied written visual direction is in DESIGN_SYSTEM.md. The original hero image was generated for this build because no design-reference files were present.
