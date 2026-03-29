# 🚀 Cloud SOC Monitoring Dashboard

## 📌 Overview

This project implements a **Cloud-based Security Operations Center (SOC)** using AWS and a custom-built web dashboard.
It detects SSH brute-force attacks in real time, monitors system activity, and visualizes security metrics.

---

## ⚙️ Features

* 🔍 Real-time SSH attack detection using CloudWatch Logs
* 📊 Monitoring of CPU, Network, and system activity
* 🚨 Alerting using AWS SNS
* 🖥️ Custom SOC dashboard (Node.js + JavaScript)
* 🛡️ Attack simulation using Parrot OS

---

## 🏗️ Architecture

```
Attacker (Parrot OS)
        ↓
EC2 Instance
        ↓
CloudWatch Logs
        ↓
Metric Filters
        ↓
CloudWatch Dashboard
        ↓
Node.js Backend API
        ↓
Custom SOC Dashboard
```

---

## 📸 Screenshots

### 🔹 AWS CloudWatch Dashboard
![AWS Dashboard](screenshots/cloudwatch-dashboard.png)

### 🔹 Custom SOC Dashboard
![Custom Dashboard](screenshots/soc-dashboard.png)

### 🔹 SSH Alert Notification
![SSH Alert](screenshots/ssh-alert.png)


## 🛠️ Tech Stack

* AWS EC2
* AWS CloudWatch
* AWS SNS
* Node.js (Backend)
* HTML, CSS, JavaScript (Frontend)

---

## ▶️ How to Run

### 1. Start Backend

```
cd backend
node server.js
```

### 2. Start Frontend

```
cd frontend
python3 -m http.server 8080
```

### 3. Open Dashboard

```
http://localhost:8080
```

---

## 🧪 Attack Simulation

Run from another terminal:

```
ssh fakeuser@YOUR_PUBLIC_IP
```

This generates failed login attempts which are reflected in the dashboard.

---

## 📌 Key Highlights

* Built a real-time cloud security monitoring system
* Integrated AWS services with a custom dashboard
* Detected brute-force attacks using log analysis
* Implemented alerting for incident response

---

## 👨‍💻 Author

**Sidharth Bhangalia**
