# Local coding assessments

For an existing Docker Desktop runner published on port 2000, set
`PISTON_BASE_URL=http://host.docker.internal:2000/api/v2` in the project root .env.
Run `docker compose up -d --no-deps --wait backend` from the root after changing it.
The optional compose.piston.yaml overlay uses its own internal runner instead.
Use a private isolated runner endpoint when deploying away from Docker Desktop.

Run `mvn.cmd test "-Dpiston.live=true" "-Dtest=PistonAssessmentLiveTest"` in backend
with local MySQL settings and Piston listening on localhost:2000. The test uses
a simulated student identity, real Spring request handling, MySQL and Piston.
Test records roll back after each language. It does not test login or OTP.

The local Piston Java package runs source files directly. Compilation and JVM startup count toward the execution time. The backend adds 7 seconds of CPU and 9 seconds of elapsed time for Java, capped at 10 and 15 seconds respectively. Submitted code can use any unused allowance. Other languages keep a maximum of 3 seconds of CPU.

When recreating the local Piston service, include the override from this directory. Adjust the path if Piston is installed elsewhere.

```powershell
docker compose -f "$HOME/Downloads/piston/docker-compose.yaml" -f ./piston.override.yaml up -d --no-deps api
Invoke-RestMethod http://localhost:2000/api/v2/runtimes
```

Wait for the runtime list to show Java and Python. Startup can take several minutes on Windows while Piston updates permissions on the mounted packages.

Verify both languages with the backend client using the default two-second assessment and 256 MB memory settings.

```powershell
mvn.cmd test "-Dpiston.live=true" "-Dtest=PistonLiveTest"
```
