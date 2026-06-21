node ("sfdc-server") {
  try {
    stage('Checkout') {
      sh 'pwd'
      checkout scm
    }
    stage('RemoveContainer'){
      sh 'docker stop renweb_build || true'
      sh 'docker rm renweb_build || true'
      sh 'docker ps -a'
    }
    stage('RemoveImage'){
      sh 'docker rmi renweb:build || true'
      sh 'docker images'
    }
    
    stage('Environment') {
      sh 'git --version'
      echo "Branch: ${env.BRANCH_NAME}"
      sh 'docker -v /var/run/docker.sock:/var/run/docker.sock'
      sh 'printenv'
    }
    stage('Build Docker Test'){
     sh 'docker build -t react-test -f Dockerfile.test --no-cache .'
    }
    stage('Docker test'){
      sh 'docker run --rm react-test'
    }
    stage('Clean Docker test'){
      sh 'docker rmi react-test'
    }
    /*stage('Deploy'){
      if(env.BRANCH_NAME == 'master'){
        sh 'docker build -t renweb --no-cache .'
        sh 'docker tag renweb localhost:5000/renweb'
        sh 'docker push localhost:5000/renweb'
        sh 'docker rmi -f renweb localhost:5000/renweb'
      }
    }*/
    stage('BuildImage') {
      sh 'cp /data/renweb/.env /home/jenkins/workspace/Jenkins_SFDC_Test_jenkinsTest/renweb/renweb-backend'
      sh 'docker build -t renweb:build --no-cache .'
    }
    stage('RunContainer'){
      sh 'docker run --name renweb_build -it -d -p 3002:3000 renweb:build'
    }
    stage('PrintDockerSituation'){
      sh 'docker images'
      sh 'docker ps -a'
    }
  }
  catch (err) {
    throw err
  }
}