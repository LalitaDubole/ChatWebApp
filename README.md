\# Chat Web App



A real-time chat web application built with Spring Boot and WebSockets, with MySQL for storing users and messages. This one's a browser-based version of a chat app — no desktop client needed, everything runs through the browser.



\## What it does



\- Real-time messaging in the browser using WebSockets (no page refresh needed to see new messages)

\- User and message data stored in MySQL through Spring Data JPA

\- Clean separation between controllers, services, and repositories following typical Spring Boot layering

\- Simple HTML/JS frontend that connects to the backend over WebSocket



\## Built with



\- Java + Spring Boot

\- Spring WebSocket

\- Spring Data JPA (Hibernate)

\- MySQL

\- Maven

\- HTML, CSS, JavaScript (frontend)



\## Project structure



```

ChatWebApp/

├── src/

│   ├── main/

│   │   ├── java/com/chat/ChatWebApp/

│   │   │   ├── ChatWebAppApplication.java     -> main entry point

│   │   │   ├── config/

│   │   │   │   ├── SecurityConfig.java        -> security setup

│   │   │   │   ├── WebSocketConfig.java       -> websocket configuration

│   │   │   │   └── WebSocketEventListener.java -> handles connect/disconnect events

│   │   │   ├── controller/

│   │   │   │   ├── AuthController.java        -> login/auth endpoints

│   │   │   │   └── ChatController.java        -> chat message endpoints

│   │   │   ├── model/

│   │   │   │   ├── User.java

│   │   │   │   ├── Message.java

│   │   │   │   └── ChatMessage.java

│   │   │   ├── repository/

│   │   │   │   ├── UserRepository.java

│   │   │   │   └── MessageRepository.java

│   │   │   └── service/

│   │   │       ├── UserService.java

│   │   │       └── MessageService.java

│   │   └── resources/

│   │       ├── application.properties         -> DB and server config

│   │       └── static/

│   │           ├── index.html

│   │           ├── chat.html

│   │           └── chat.js

│   └── test/

│       └── java/com/chat/ChatWebApp/

│           └── ChatWebAppApplicationTests.java

├── pom.xml

├── mvnw / mvnw.cmd

└── .gitignore

```



\## Running it locally



You'll need Java, Maven (or just use the included `mvnw` wrapper), and MySQL running (XAMPP works fine).



\*\*1. Clone the repo\*\*

```bash

git clone https://github.com/LalitaDubole/ChatWebApp.git

cd ChatWebApp

```



\*\*2. Create the database\*\*



Open MySQL / phpMyAdmin and create a database called `chatapp`:

```sql

CREATE DATABASE chatapp;

```

Tables get created automatically on first run since `spring.jpa.hibernate.ddl-auto=update` is set.



\*\*3. Check the DB config\*\*



`src/main/resources/application.properties` is already set up for a local XAMPP MySQL instance (`root` user, no password, port 3306). Update it if your setup is different.



\*\*4. Run the app\*\*

```bash

mvnw spring-boot:run

```

or if you have Maven installed globally:

```bash

mvn spring-boot:run

```



\*\*5. Open it in the browser\*\*



Once it's running, go to:

```

http://localhost:8080

```



\## How it's put together



The backend is a Spring Boot app that exposes chat functionality over WebSocket, so messages get pushed to connected clients instantly instead of the browser having to keep polling for updates. `WebSocketConfig` sets up the endpoint clients connect to, and `WebSocketEventListener` keeps track of when users join or leave. On the data side, `UserService` and `MessageService` handle the logic, while the repositories talk to MySQL through JPA. The frontend is kept simple — plain HTML/JS in the `static` folder — just enough to connect to the socket and display the chat.



Note: Spring Security is currently disabled in the config (there's a line for it in `application.properties`) — the plan is to enable proper authentication later.



\## About



Built by Lalita Dubole, MCA student.

