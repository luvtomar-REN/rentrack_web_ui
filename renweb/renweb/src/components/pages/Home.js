import React from "react";

class Home extends React.Component {
  render() {
    return (
      <>
        <div className="app">
          <div className="container top">
            <h1>Welcome to Rentrack Live</h1>
            <div className="links box wide">
              This site is intended to be a 1 stop shop for all your daily
              tasks. <br /> <br />
              If you are having trouble accessing your account please send an
              email to it@renrns.com.
              <br />
              <br />
              If you experience any issues with a feature on the website please
              place a support ticket here:{" "}
              <a href="https://tuleapsv.renrns.local/plugins/tracker/?tracker=122&func=new-artifact" target="_blank" rel="noopener noreferrer">
                {" "}
                Place A Support Ticket.
              </a>
            </div>
            <div className="box links footer">
              <h3>Useful Links:</h3>
              <a href="https://wiki-server/bs/index.php?title=Main_Page" target="_blank" rel="noopener noreferrer">
                Wiki
              </a>{" "}
              <br />
              <a href="https://tuleapsv.renrns.local/">
                Project Management (Tuleap){" "}
              </a>
              <br />
              <a href="https://tuleapsv.renrns.local/plugins/tracker/?tracker=122&func=new-artifact" target="_blank" rel="noopener noreferrer">
                {" "}
                Place A Support Ticket.
              </a>
            </div>
          </div>
        </div>
      </>
    );
  }
}

export default Home;
