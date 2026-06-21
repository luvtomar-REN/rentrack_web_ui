import React from "react";
import "./react-tabs.css";
import SubmitButton from "../reusableComponents/SubmitButton";
import Table from "../reusableComponents/ReactTable";
import { alertService } from "../common/alert.service";
import { Box, Grid, FormControlLabel, Checkbox } from "@material-ui/core";
import PopUp from "../reusableComponents/PopUp";
import { timeout } from "rxjs/operators";
import TableControlled from "../reusableComponents/TableControlled";
import TextBox from "../reusableComponents/TextBox";
import { DropdownList, Multiselect } from "react-widgets";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import Tooltip from "@material-ui/core/Tooltip";
import Employees from "./EmployeesPage";
import { Tab, Tabs, TabList, TabPanel } from "react-tabs";
import Can from "../authentication/Can";
import UserStore from "../../stores/UserStore";
import HRDirectReports from "./HRDirectReportsPage";
import HRPositions from "./HRPositionsPage";
import HRTraining from "./HRTrainingPage";
import HRBasicDetails from "./HRBasicDetailsPage";

class HR extends React.Component {
    constructor(props){
        super(props);
        this._isMounted = false;
        this.state= {
          tabIndex: 0,
          loadedDetails: false,
          largeScreen: true,
        }
        this.handleInputChange = this.handleInputChange.bind(this);
    }

    async componentDidMount() {
        this._isMounted = true;
        this.updateDimensions();
        window.addEventListener("resize", this.updateDimensions.bind(this));
        this._isMounted && this.setState({
            loadedDetails: true,
        });
    }

    async componentWillUnmount() {
      this._isMounted = false;
      window.removeEventListener("resize", this.updateDimensions.bind(this));
    }

    updateDimensions(){
      if (window.innerWidth > 960) {
        this.setInputValue('largeScreen',true)
      } else {
        this.setInputValue('largeScreen',false)
      }
    }

    setInputValue(property, val) {
      this._isMounted && this.setState(
        {
          [property]: val,
        }
      );
    }

    handleInputChange(event) {
        const target = event.target;
        const value = target.type === "checkbox" ? target.checked : target.value;
        const name = target.name;

        this._isMounted && this.setState(
        {
            [name]: value,
        });
    }

    render(){
        if (!this.state.loadedDetails) {
          return (
            <div className="app">
              <div className="container2">Loading...</div>
            </div>
          );
        }
        return(
            <div className="app">
              <div className="container2">
                <Can
                  role={UserStore.permissions}
                  perform="hr:edit"
                  yes={() => (
                      <Tabs
                          className="stretch"
                          selectedIndex={this.state.tabIndex}
                          onSelect={(index) => this.setState({ tabIndex: index })}
                      >          
                          <TabList>
                            <Tab><h2>Employees</h2></Tab>
                            <Tab><h2>Direct Reports</h2></Tab>
                            <Tab><h2>Positions</h2></Tab>
                            <Tab><h2>Training</h2></Tab>
                          </TabList>

                          <TabPanel>
                            <Employees />
                          </TabPanel>

                          <TabPanel>
                            <HRDirectReports />
                          </TabPanel>

                          <TabPanel>
                            <HRPositions />
                          </TabPanel>

                          <TabPanel>
                            <HRTraining />
                          </TabPanel>

                      </Tabs>
                  )}
                  no={() => (
                    <Tabs
                        className="stretch"
                        selectedIndex={this.state.tabIndex}
                        onSelect={(index) => this.setState({ tabIndex: index })}
                    >          
                        <TabList>
                          <Tab><h2>My Basic Details</h2></Tab>
                          <Tab><h2>My Training</h2></Tab>
                        </TabList>

                        <TabPanel>
                          <HRBasicDetails />
                        </TabPanel>

                        <TabPanel>
                          <HRTraining />
                        </TabPanel>

                    </Tabs>
                )}
                />
              </div>
            </div>
        )
    }
}

export default HR