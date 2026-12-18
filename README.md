# Inventory-Management-System-Containerized-application-using-Docker

## How to Run the Project

### Prerequisites

Make sure you have installed:

- Docker Desktop
- Git

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Navigate to the Project Directory

```bash
cd InventoryAPI
```

### Step 3: Start Docker Desktop

Open Docker Desktop and wait until Docker is running.

### Step 4: Build and Run the Containers

Run the following command:

```bash
docker compose up -d --build
```

This command builds the backend image and starts both the frontend and backend containers.

### Step 5: Check Running Containers

```bash
docker compose ps
```

Make sure both containers are running.

### Step 6: Access the Application

Open the following URLs in your browser:

| Component | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| API Documentation | http://localhost:8000/docs |

### Stop the Application

To stop the containers, run:

```bash
docker compose down
```

### Start the Application Again

To start the existing containers again:

```bash
docker compose up -d
```

### View Container Logs

To check backend logs:

```bash
docker compose logs inventory-api
```

To check frontend logs:

```bash
docker compose logs frontend
```

### Database Persistence

The application uses SQLite for database storage.

Database files are stored in the project's `data` directory, which is mounted into the backend container using a Docker volume mapping. Therefore, product data remains available after stopping and restarting the containers.

**Note:** Do not delete the `data` directory if you want to preserve your inventory records.
