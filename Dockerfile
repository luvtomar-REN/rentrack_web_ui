# Extending image
FROM node:latest

RUN apt-get update
RUN apt-get upgrade -y
RUN apt-get -y install autoconf automake libtool nasm make pkg-config git apt-utils

# Create app directory
RUN mkdir -p /usr/src/app
WORKDIR /usr/src/app

# Versions
RUN npm -v
RUN node -v


# Bundle app source
COPY . /usr/src/app

# Port to listener
EXPOSE 3000

# Environment variables
ENV NODE_ENV production
ENV PORT 3000
ENV PUBLIC_PATH "/"

# Build frontend
WORKDIR /usr/src/app/renweb/renweb/
RUN npm install
RUN npm run-script build
# Remove old build from server, and add new one
RUN rm -rf /usr/src/app/renweb/renweb-backend/build
RUN mv /usr/src/app/renweb/renweb/build /usr/src/app/renweb/renweb-backend/build