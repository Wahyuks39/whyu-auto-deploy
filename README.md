# WHYU AUTO DEPLOY

Claymorphism dashboard for deploying static websites to Vercel.

## Deploy
1. Upload this folder to a new GitHub repository.
2. Import the repository in Vercel.
3. Deploy with the default settings.
4. Open the deployed dashboard, enter a Vercel API token, project name, and a ZIP containing your static website.
5. Keep ZIP under 4 MB for this starter version.

## Notes
- Token is sent from the browser to the dashboard API for each request. It is not stored server-side.
- Optional browser storage uses localStorage; only enable on a trusted personal device.
- This starter sends files in the Vercel v13 deployment request. API limits and account/project permissions may affect deployment.
- Static sites are the intended first version. Framework builds and custom build commands are not included.
