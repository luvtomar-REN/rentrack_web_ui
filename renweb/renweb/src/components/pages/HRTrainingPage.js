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
import UserStore from "../../stores/UserStore";
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import TextareaAutosize from '@material-ui/core/TextareaAutosize';
import { makeStyles } from '@material-ui/core/styles';
import TextField from '@material-ui/core/TextField';
import Can from "../authentication/Can";

class HRTraining extends React.Component {
    constructor(props){
        super(props);
        this._isMounted = false;
        this.state= {
          loadedDetails: false,
          largeScreen: true,

          //router call state variables
          user:{},
          allEmployees:[],
          allTrainingRecords:[],

          //employees table state variables
          employeesColumns:[
            {
                Header: "Name",
                accessor: "employee.fullName",
            },
            {
                Header: "Training Display Name",
                accessor: "record.name",
            },
            {
                Header: "Last Completed",
                accessor: "lastCompleted",
            },
            {
                Header: "Grade Received",
                accessor: "grade",
            },
          ],
          selectedEmployeeNames:[],
        }
        this.handleInputChange = this.handleInputChange.bind(this);
    }

    async componentDidMount() {
        this._isMounted = true;
        this.updateDimensions();
        window.addEventListener("resize", this.updateDimensions.bind(this));
        await this.getUser();
        await this.getAllTrainingRecords([],-1);
        await this.getEmployees(0, 30, ["", "", ""]);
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

    applyEmployeeFilter(){
        this.getAllTrainingRecords(this.state.selectedEmployeeNames,-1)
    }

    applyEmployeeFilterForSupervisor(){
        this.getAllTrainingRecords(this.state.selectedEmployeeNames,this.state.user.employee_id)
    }

    async getUser() {
      if (!UserStore.isLoggedIn) {
        return;
      }
      try {
        let res = await fetch("/getUser", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
  
        if (result && result.success) {
          this._isMounted && this.setState({ user: result.user});
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getEmployees(pageIndex, pageSize, filters){
      this.setState({ loadingTable: true, pageSize: pageSize });
      try {
        let res = await fetch("/getEmployees", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageIndex: pageIndex,
            pageSize: pageSize,
            departmentFilter: filters[0],
            supervisorFilter: filters[1],
            locationFilter: filters[2],
          })
        });
  
        let result = await res.json();

        if (result.employees && result.success === true) {
          this._isMounted && this.setState({ allEmployees: result.employees, pageCount: Math.ceil(result.total / pageSize) });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
       this.setState({ loadingTable: false });
    }

    async getAllTrainingRecords(employees,supervisorID){
      try {
        let res = await fetch("/getAllTrainingRecords", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
              employees: employees,
              supervisorID: supervisorID,
          })
        });
  
        let result = await res.json();
        console.log(result)

        if (result.trainingRecords && result.success === true) {
          this._isMounted && this.setState({ allTrainingRecords: result.trainingRecords?result.trainingRecords:[], total: result.total });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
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
                <div className="transparent box stretch">
                    <Box flexDirection="column" display="flex" width="100%">
                        <Can
                            role={UserStore.permissions}
                            perform="hr:edit"
                            yes={() => (
                                <Box justifyContent="space-around" display="flex" flexDirection="column">
                                    <Box p={2}>
                                        <h3>All Employees' Training History</h3>
                                    </Box>
        
                                    <Box p={2} display="flex" flexDirection="column">
                                        <Box><span>Filter the list by employee(s):</span></Box>
                                        <Box width={200}>
                                            <Multiselect
                                                busySpinner={<span className="fas fa-sync fa-spin" />}
                                                filter
                                                data={this.state.allEmployees.map(employee => employee.fullName)}
                                                defaultValue={this.state.selectedEmployeeNames}
                                                onChange={value => this.setState({selectedEmployeeNames: value}, () => {this.applyEmployeeFilter()})}
                                            />
                                        </Box>
                                    </Box>
        
                                    <Box p={2}>
                                      <Table
                                        columns={this.state.employeesColumns}
                                        data={this.state.allTrainingRecords}
                                        getRowProps={(row) => ({
                                          className: "clickable",
                                          onClick: () => {
                                          },
                                        })}
                                      />
                                    </Box>
                                </Box>
                            )}
                            no={() => (
                                <Box justifyContent="space-around" display="flex" flexDirection="column">
                                    {this.state.allEmployees.map(emp => emp.supervisor?emp.supervisor.id:-1).includes(this.state.user.employee_id)?
                                    <>
                                        <Box p={2}>
                                            <h3>My Employees' Training History</h3>
                                        </Box>
            
                                        <Box p={2} display="flex" flexDirection="column">
                                            <Box><span>Filter the list by employee(s):</span></Box>
                                            <Box width={200}>
                                                <Multiselect
                                                    busySpinner={<span className="fas fa-sync fa-spin" />}
                                                    filter
                                                    data={this.state.allEmployees.filter(employee => employee.supervisor.id === this.state.user.employee_id).map(employee => employee.fullName)}
                                                    defaultValue={this.state.selectedEmployeeNames}
                                                    onChange={value => this.setState({selectedEmployeeNames: value}, () => {this.applyEmployeeFilterForSupervisor()})}
                                                />
                                            </Box>
                                        </Box>
            
                                        <Box p={2}>
                                        <Table
                                            columns={this.state.employeesColumns}
                                            data={this.state.allTrainingRecords}
                                            getRowProps={(row) => ({
                                            className: "clickable",
                                            onClick: () => {
                                            },
                                            })}
                                        />
                                        </Box>
                                    </>
                                    :<>
                                        <Box p={2}>
                                            <h3>My Training History</h3>
                                        </Box>
            
                                        <Box p={2}>
                                        <Table
                                            columns={this.state.employeesColumns}
                                            data={this.state.allTrainingRecords.filter(rec => rec.employee.id === this.state.user.employee_id)}
                                            getRowProps={(row) => ({
                                            className: "clickable",
                                            onClick: () => {
                                            },
                                            })}
                                        />
                                        </Box>
                                    </>}
                                </Box>
                            )}
                        />

                    </Box>

                </div>
              </div>
            </div>
        )
    }
}

export default HRTraining