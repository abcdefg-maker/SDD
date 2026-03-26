# Deploy Skill

Deploy code to production environment.

## Usage

```
/deploy [commit message]
```

## Description

This skill automates the deployment process:
1. Stage and commit all changes
2. Push to remote repository
3. Deploy to production server

## Instructions

When the user invokes `/deploy`, follow these steps:

### Step 1: Check Git Status
Run `git status` to see what files have changed. If there are no changes, inform the user and skip to Step 4.

### Step 2: Commit Changes
- If the user provided a commit message, use it
- If not, analyze the changes and generate an appropriate commit message
- Stage all relevant files (avoid staging sensitive files like .env)
- Create the commit with the message ending with:
  ```
  Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>
  ```

### Step 3: Push to Remote
Push the changes to the remote repository:
```bash
git push origin $(git branch --show-current)
```

### Step 4: Deploy to Production
Run the deployment script:
```bash
./deploy.sh
```

This script will:
- SSH to server ubuntu@34.220.119.9
- Stop old backend and frontend processes
- Pull latest code
- Install dependencies
- Restart backend service (port 8484)
- Build and restart frontend service (port 4173)

### Step 5: Verify Deployment
After deployment, verify the services are running:
```bash
ssh ubuntu@34.220.119.9 "ps aux | grep -E 'uvicorn|vite' | grep -v grep"
```

Report the deployment status to the user, including:
- Commit hash
- Files changed
- Services status
- Frontend URL: http://34.220.119.9:4173
- Backend API docs: http://34.220.119.9:8484/docs