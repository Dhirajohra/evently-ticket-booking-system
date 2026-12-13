# My AI Usage

## AI tool

ChatGPT (OpenAI).

## How I used it

I used ChatGPT as an assistant for selected parts of the Evently assessment workflow:

1. **Documentation:** I used it to organize and draft the project README and supporting technical documentation, including API, architecture, database, testing, and deployment explanations.

2. **Diagrams:** I used it to help plan, describe, and refine system architecture, data-flow diagrams, the entity-relationship diagram, authentication flow, booking/cancellation flows, sequence diagrams, and deployment architecture.

3. **Testing Assistance:** I used ChatGPT to help plan test scenarios, draft and refine unit and integration test cases, identify edge cases, and improve test coverage. This included authentication, event management, event searching, booking creation, cancellation, refund calculations, concurrent booking attempts, seat availability, and frontend component and service testing. I also used it to understand test failures and troubleshoot issues. I executed the tests in my local environment and reviewed the results.

4. **Troubleshooting:** I shared relevant errors, terminal output, and screenshots to get help diagnosing some TypeScript, Prisma, database, test, frontend-integration, and deployment issues. I then applied and checked the proposed fixes in my project environment.

5. **Deployment:** I used it for step-by-step guidance on Git/GitHub, Vercel project configuration, Neon PostgreSQL setup, environment variables, production migrations, CORS, and deployment verification.

## How I reviewed AI assistance

I treated AI output as suggestions rather than an automatic source of truth. I reviewed the guidance, made the configuration and implementation changes in my own project, ran the commands, checked the test/build output, and inspected the deployed application and production database. I remain responsible for the project code, deployment settings, test results, and final submission.

## Testing results

The test suites executed in my project reported:

- **Backend:** 51 tests passed across 8 test files.
- **Frontend:** 36 tests passed across 8 test files.

I reviewed the test output and used the results to verify the implemented functionality.

## Reflection

ChatGPT helped me structure technical material, develop testing scenarios, reason through unfamiliar deployment steps, and shorten the time spent investigating errors. The main lesson was to verify suggestions against the actual source files, terminal output, test results, and deployed environment. AI assistance did not replace implementing the solution, running tests, or checking the production system.

> Before submission, confirm that this declaration covers every AI tool and every AI-assisted activity used on the assessment. The assessment also requires original, complete AI chat histories in `prompts/` and a co-author trailer on every AI-assisted commit. See the root `README.md` checklist and `prompts/README.md`.
