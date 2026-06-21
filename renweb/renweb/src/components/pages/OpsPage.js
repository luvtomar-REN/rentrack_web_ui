import React from "react";
import { Tabs, TabList, TabPanel, Tab } from "react-tabs";
import FloorTool from "./FloorToolPage";

class Ops extends React.Component {
  render() {
    return (
      <>
        <div className="app">
            <div className="container top">
                <Tabs>
                    <TabList>
                        <Tab>Floor Tool</Tab>
                    </TabList>
                    <TabPanel>
                        <FloorTool />
                    </TabPanel>
                </Tabs>
            </div>
        </div>
      </>
    );
  }
}

export default Ops;
