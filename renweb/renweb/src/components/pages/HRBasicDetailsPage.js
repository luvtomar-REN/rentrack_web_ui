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
import Collapsible from "../reusableComponents/Collapsible";
import { emailValidate, phoneValidate } from "../common/inputValidationHelpers";

class HRBasicDetails extends React.Component {
    constructor(props){
        super(props);
        this._isMounted = false;
        this.state= {
          loadedDetails: false,
          largeScreen: true,

          //router call state variables
          user:{},

          //emergency contact column variables
          emergencyContactsColumns:[
            {
                Header: "Name",
                accessor: "fullName",
            },
            {
                Header: "Delete",
                accessor: "delete",
            },
          ],

          //current user's employee details state variables
          selectedEmployeeId:-1,
          selectedEmployeeFirstName: "",
          selectedEmployeeLastName: "",
          selectedEmployeeWorkEmail: "",
          selectedEmployeeWorkPhone: "",
          selectedEmployeePersonalEmail: "",
          selectedEmployeePersonalPhone: "",
          selectedEmployeeAddressSuite: "",
          selectedEmployeeAddressStreet2: "",
          selectedEmployeeAddressCity: "",
          selectedEmployeeAddressStateProvince: "",
          selectedEmployeeAddressCountry: "",
          selectedEmployeeAddressPostal: "",
          selectedEmployeeAddressStreet1: "",
          selectedEmployeeOriginalEmergencyContacts:[],

          //new / selected emergency contact state variables
          emergencyContactFirstName:"",
          emergencyContactLastName:"",
          emergencyContactPhone:"",
          emergencyContactEmail:"",
          emergencyContactFirstName:"",
          emergencyContactRelation:"",
          selectedEmergencyContactIndex:-1,
          addEditEmergencyContactPopup: false,
          newContact: false,
          confirmEmergencyContactDeletePopup: false,
          emergencyContactIndexToDelete:-1,
        }
        this.handleInputChange = this.handleInputChange.bind(this);
        this.deleteEC = this.deleteEC.bind(this);
    }

    async componentDidMount() {
        this._isMounted = true;
        this.updateDimensions();
        window.addEventListener("resize", this.updateDimensions.bind(this));
        await this.getUser();
        await this.getUserEmployeeBasicDetails();
        this._isMounted && this.setState({
            loadedDetails: true,
        });
    }

    async componentWillUnmount() {
      this._isMounted = false;
      window.removeEventListener("resize", this.updateDimensions.bind(this));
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
          console.log(result.user)
          this._isMounted && this.setState({ user: result.user});
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getUserEmployeeBasicDetails(){
        try {
          let res = await fetch("/getUserEmployeeBasicDetails", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
                employeeID: this.state.user.employee_id,
            })
          });
    
          let result = await res.json();
  
          if (result.employee && result.success === true) {
            console.log(result.employee)
            this.setInputValue("selectedEmployeeId",result.employee.id)
            this.setInputValue("selectedEmployeeFirstName",result.employee.firstName)
            this.setInputValue("selectedEmployeeLastName",result.employee.lastName)
            this.setInputValue("selectedEmployeeWorkEmail",result.employee.workEmail)
            this.setInputValue("selectedEmployeeWorkPhone",result.employee.workPhone)
            this.setInputValue("selectedEmployeePersonalEmail",result.employee.personalEmail)
            this.setInputValue("selectedEmployeePersonalPhone",result.employee.personalPhone)
            this.setInputValue("selectedEmployeeAddressSuite",result.employee.homeAddress?result.employee.homeAddress.suite:"")
            this.setInputValue("selectedEmployeeAddressStreet1",result.employee.homeAddress?result.employee.homeAddress.street1:"")
            this.setInputValue("selectedEmployeeAddressStreet2",result.employee.homeAddress?result.employee.homeAddress.street2:"")
            this.setInputValue("selectedEmployeeAddressCity",result.employee.homeAddress?result.employee.homeAddress.city:"")
            this.setInputValue("selectedEmployeeAddressStateProvince",result.employee.homeAddress?result.employee.homeAddress.stateProvince:"")
            this.setInputValue("selectedEmployeeAddressCountry",result.employee.homeAddress?result.employee.homeAddress.country:"")
            this.setInputValue("selectedEmployeeAddressPostal",result.employee.homeAddress?result.employee.homeAddress.postal:"")
            this.setInputValue("selectedEmployeeOriginalEmergencyContacts",result.employee.emergencyContacts?result.employee.emergencyContacts:"")
          } else if (result && result.success === false) {
            console.log(result.msg);
          }
        } catch (e) {
          console.log(e);
        }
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

    selectEmergencyContact(index){
      this.setInputValue("selectedEmergencyContactIndex",index)
      this.setInputValue("emergencyContactFirstName",this.state.selectedEmployeeOriginalEmergencyContacts[index].firstName)
      this.setInputValue("emergencyContactLastName",this.state.selectedEmployeeOriginalEmergencyContacts[index].lastName)
      this.setInputValue("emergencyContactPhone",this.state.selectedEmployeeOriginalEmergencyContacts[index].phone)
      this.setInputValue("emergencyContactEmail",this.state.selectedEmployeeOriginalEmergencyContacts[index].email)
      this.setInputValue("emergencyContactRelation",this.state.selectedEmployeeOriginalEmergencyContacts[index].relation)
      this.setInputValue("addEditEmergencyContactPopup",true)
    }

    deleteEC(index){
      this.setInputValue("confirmEmergencyContactDeletePopup", true)
      this.setInputValue("emergencyContactIndexToDelete",index)
    }

    async addNewEmergencyContact(){
      if (this.state.emergencyContactFirstName === "" ||
      this.state.emergencyContactLastName === "" ||
      this.state.emergencyContactWork === "" ||
      this.state.emergencyContactPhone === "" ||
      this.state.emergencyContactEmail === ""
      ) {
        alertService.error("None of the fields can be left blank.")
        return
      }
      if (!emailValidate(this.state.emergencyContactEmail)){
        alertService.error("Invalid format for new emergency contact email.")
        return
      }
      if (!phoneValidate(this.state.emergencyContactPhone)){
        alertService.error("Invalid format for new emergency contact phone number.")
        return
      }

      try {
        let res = await fetch("/addNewEmergencyContact", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            employeeID: this.state.selectedEmployeeId,
            firstName: this.state.emergencyContactFirstName,
            lastName: this.state.emergencyContactLastName,
            phone: this.state.emergencyContactPhone,
            email: this.state.emergencyContactEmail,
            relation: this.state.emergencyContactRelation,
          })
        });
  
        let result = await res.json();
        if (result.success === false){
          console.log(result.msg)
        } else if (result.success === true){
          alertService.success("Successfully added the new emergency contact details.")
          this.getUserEmployeeBasicDetails()
        }
      } catch (e) {
        console.log(e);
      }
    }

    async saveEmergencyContactUpdates(){
      if (this.state.emergencyContactFirstName === "" ||
      this.state.emergencyContactLastName === "" ||
      this.state.emergencyContactWork === "" ||
      this.state.emergencyContactPhone === "" ||
      this.state.emergencyContactEmail === ""
      ) {
        alertService.error("None of the fields can be left blank.")
        return
      }
      if (!emailValidate(this.state.emergencyContactEmail)){
        alertService.error("Invalid format for new emergency contact email.")
        return
      }
      if (!phoneValidate(this.state.emergencyContactPhone)){
        alertService.error("Invalid format for new emergency contact phone number.")
        return
      }

      try {
        let res = await fetch("/saveEmergencyContactUpdates", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            employeeID: this.state.selectedEmployeeId,
            firstName: this.state.emergencyContactFirstName,
            lastName: this.state.emergencyContactLastName,
            phone: this.state.emergencyContactPhone,
            email: this.state.emergencyContactEmail,
            relation: this.state.emergencyContactRelation,
            firstNameOriginal: this.state.selectedEmployeeOriginalEmergencyContacts[this.state.selectedEmergencyContactIndex].firstName,
            lastNameOriginal: this.state.selectedEmployeeOriginalEmergencyContacts[this.state.selectedEmergencyContactIndex].lastName,
            phoneOriginal: this.state.selectedEmployeeOriginalEmergencyContacts[this.state.selectedEmergencyContactIndex].phone,
            emailOriginal: this.state.selectedEmployeeOriginalEmergencyContacts[this.state.selectedEmergencyContactIndex].email,
            relationOriginal: this.state.selectedEmployeeOriginalEmergencyContacts[this.state.selectedEmergencyContactIndex].relation,
          })
        });
  
        let result = await res.json();
        if (result.success === false){
          console.log(result.msg)
        } else if (result.success === true){
          alertService.success("Successfully updated the selected emergency contact details.")
          this.getUserEmployeeBasicDetails()
        }
      } catch (e) {
        console.log(e);
      }
    }

    async deleteEmergencyContact(){
      try {
        let res = await fetch("/deleteEmergencyContact", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            employeeID: this.state.selectedEmployeeId,
            firstNameOriginal: this.state.selectedEmployeeOriginalEmergencyContacts[this.state.emergencyContactIndexToDelete].firstName,
            lastNameOriginal: this.state.selectedEmployeeOriginalEmergencyContacts[this.state.emergencyContactIndexToDelete].lastName,
            phoneOriginal: this.state.selectedEmployeeOriginalEmergencyContacts[this.state.emergencyContactIndexToDelete].phone,
            emailOriginal: this.state.selectedEmployeeOriginalEmergencyContacts[this.state.emergencyContactIndexToDelete].email,
            relationOriginal: this.state.selectedEmployeeOriginalEmergencyContacts[this.state.emergencyContactIndexToDelete].relation,
          })
        });
  
        let result = await res.json();
        if (result.success === false){
          console.log(result.msg)
        } else if (result.success === true){
          alertService.success("Successfully deleted the selected emergency contact.")
          this.getUserEmployeeBasicDetails()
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
                      <Box p={2}>
                        {this.state.newEmployee?<h3>New Employee Details:</h3>:<h3>Employee Details:</h3>}
                      </Box>

                      
                      <Collapsible
                        closedContainerClass="box stretch"
                        closed={
                          <div className="grid2by2">
                            <h2>Basic Data</h2>

                            <div className="centered">
                              {" "}
                              <i className="fas fa-plus"></i>{" "}
                            </div>
                          </div>
                        }
                        containerClass="transparent box stretch"
                        open={
                          <div>
                            <strong>Basic Data:</strong><br/><br/>
                            <Box justifyContent="space-between" display="flex" flexDirection="row" flexWrap="wrap">
                        
                              <Box p={2}>
                                <TextBox
                                  required
                                  label="First Name"
                                  type="text"
                                  value={this.state.selectedEmployeeFirstName?this.state.selectedEmployeeFirstName:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeFirstName", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>

                              <Box p={2}>
                                <TextBox
                                  required
                                  label="Last Name"
                                  type="text"
                                  value={this.state.selectedEmployeeLastName?this.state.selectedEmployeeLastName:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeLastName", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>

                              <Box p={2}>
                                <TextBox
                                  required
                                  label="Work Email"
                                  type="text"
                                  value={this.state.selectedEmployeeWorkEmail}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeWorkEmail", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>

                              <Box p={2}>
                                <TextBox
                                  label="Work Phone"
                                  type="text"
                                  value={this.state.selectedEmployeeWorkPhone}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeWorkPhone", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>

                            </Box>
                          </div>
                        }
                      />
                      
                      <Collapsible
                        closedContainerClass="box stretch"
                        closed={
                          <div className="grid2by2">
                            <h2>Personal Data</h2>

                            <div className="centered">
                              {" "}
                              <i className="fas fa-plus"></i>{" "}
                            </div>
                          </div>
                        }
                        containerClass="transparent box stretch"
                        open={
                          <div>
                            <strong>Personal Data:</strong><br/><br/>  

                            <Box justifyContent="space-around" display="flex" flexDirection={this.state.largeScreen?"row":"column"}>
                              <Box p={2}>
                                <TextBox
                                  label="Personal Email"
                                  type="text"
                                  value={this.state.selectedEmployeePersonalEmail?this.state.selectedEmployeePersonalEmail:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeePersonalEmail", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>                          

                              <Box p={2}>
                                <TextBox
                                  label="Personal Cell Phone"
                                  type="text"
                                  value={this.state.selectedEmployeePersonalPhone?this.state.selectedEmployeePersonalPhone:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeePersonalPhone", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                            </Box>
                          </div>
                        }
                      />
                      
                      <Collapsible
                        closedContainerClass="box stretch"
                        closed={
                          <div className="grid2by2">
                            <h2>Home Address</h2>

                            <div className="centered">
                              {" "}
                              <i className="fas fa-plus"></i>{" "}
                            </div>
                          </div>
                        }
                        containerClass="transparent box stretch"
                        open={
                          <div>
                            <strong>Home Address:</strong><br/><br/>  

                            <Box justifyContent="space-around" display="flex" flexDirection="row" flexWrap="wrap">
                              <Box p={2}>
                                <TextBox
                                  label="Suite"
                                  type="text"
                                  value={this.state.selectedEmployeeAddressSuite?this.state.selectedEmployeeAddressSuite:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAddressSuite", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>                          

                              <Box p={2}>
                                <TextBox
                                  required
                                  label="Street 1"
                                  type="text"
                                  value={this.state.selectedEmployeeAddressStreet1?this.state.selectedEmployeeAddressStreet1:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAddressStreet1", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>                          

                              <Box p={2}>
                                <TextBox
                                  label="Street 2"
                                  type="text"
                                  value={this.state.selectedEmployeeAddressStreet2?this.state.selectedEmployeeAddressStreet2:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAddressStreet2", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>                          

                              <Box p={2}>
                                <TextBox
                                  required
                                  label="City"
                                  type="text"
                                  value={this.state.selectedEmployeeAddressCity?this.state.selectedEmployeeAddressCity:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAddressCity", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>                          

                              <Box p={2}>
                                <TextBox
                                  required
                                  label="State or Province"
                                  type="text"
                                  value={this.state.selectedEmployeeAddressStateProvince?this.state.selectedEmployeeAddressStateProvince:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAddressStateProvince", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>                          

                              <Box p={2}>
                                <TextBox
                                  required
                                  label="Country"
                                  type="text"
                                  value={this.state.selectedEmployeeAddressCountry?this.state.selectedEmployeeAddressCountry:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAddressCountry", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>                          

                              <Box p={2}>
                                <TextBox
                                  required
                                  label="Postal Code"
                                  type="text"
                                  value={this.state.selectedEmployeeAddressPostal?this.state.selectedEmployeeAddressPostal:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAddressPostal", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>

                            </Box>
                          </div>
                        }
                      />
                      
                      <Collapsible
                        closedContainerClass="box stretch"
                        closed={
                          <div className="grid2by2">
                            <h2>Emergency Contacts</h2>

                            <div className="centered">
                              {" "}
                              <i className="fas fa-plus"></i>{" "}
                            </div>
                          </div>
                        }
                        containerClass="transparent box stretch"
                        open={
                          <div>
                            <Box flexDirection="row" display="flex" justifyContent="space-between">
                              <strong>Emergency Contacts:</strong>
                              <SubmitButton
                                text="Add Contact"
                                onClick={() => {
                                  this.setInputValue("newContact",true)
                                  this.setInputValue("addEditEmergencyContactPopup",true)
                                }}
                              />
                            </Box><br/><br/>    

                            <Box justifyContent="space-around" display="flex" flexDirection="row" flexWrap="wrap">
                              <Table
                                deleteFunction={this.deleteEC}
                                columns={this.state.emergencyContactsColumns}
                                data={this.state.selectedEmployeeOriginalEmergencyContacts?this.state.selectedEmployeeOriginalEmergencyContacts:[]}
                                getRowProps={(row) => ({
                                  className: "clickable",
                                  onClick: () => {
                                    this.selectEmergencyContact(row.index);
                                  },
                                })}
                              />
                            </Box>
                          </div>
                        }
                      />
                    </Box>

                    <PopUp
                      openStateVariable={this.state.confirmEmergencyContactDeletePopup}
                      onCloseFunction={()=>{this.setInputValue("confirmEmergencyContactDeletePopup",false)}}
                      title="Are you sure you want to delete this emergency contact?"
                      largeScreen={this.state.largeScreen}
                      dialogContent={
                        <>
                          <Box p={2}>
                            <Tooltip disableFocusListener title="YES">
                              <CheckCircleIcon fontSize="large" onClick={() =>{
                                this.deleteEmergencyContact();
                                this.setInputValue("confirmEmergencyContactDeletePopup",false)
                              }}/>
                            </Tooltip>
                          </Box>
                          <Box p={2}>
                            <Tooltip disableFocusListener title="NO">
                              <CancelIcon fontSize="large" onClick={() => {
                                this.setInputValue("confirmEmergencyContactDeletePopup",false)
                              }}/>
                            </Tooltip>
                          </Box>
                        </>
                      }
                    />

                    <PopUp
                      openStateVariable={this.state.addEditEmergencyContactPopup}
                      onCloseFunction={()=>{this.setInputValue("addEditEmergencyContactPopup",false)}}
                      title={this.state.newContact?"Enter new emergency contact details:":"Edit selected emergency contact details:"}
                      largeScreen={this.state.largeScreen}
                      dialogContent={
                        <Box display="flex" flexDirection="column" justifyContent="space-around">   

                          <Box justifyContent="space-around" display="flex" flexDirection="row" flexWrap="wrap">
                            <Box p={2}>
                              <TextBox
                                label="First Name"
                                type="text"
                                value={this.state.emergencyContactFirstName?this.state.emergencyContactFirstName:""}
                                onChange={event => {
                                  const { value } = event.target;
                                  this.setInputValue("emergencyContactFirstName", value);
                                }}
                                onKeyDown={(e) => {}}
                              />
                            </Box>                          

                            <Box p={2}>
                              <TextBox
                                label="Last Name"
                                type="text"
                                value={this.state.emergencyContactLastName?this.state.emergencyContactLastName:""}
                                onChange={event => {
                                  const { value } = event.target;
                                  this.setInputValue("emergencyContactLastName", value);
                                }}
                                onKeyDown={(e) => {}}
                              />
                            </Box>                          

                            <Box p={2}>
                              <TextBox
                                label="Phone Number"
                                type="text"
                                value={this.state.emergencyContactPhone?this.state.emergencyContactPhone:""}
                                onChange={event => {
                                  const { value } = event.target;
                                  this.setInputValue("emergencyContactPhone", value);
                                }}
                                onKeyDown={(e) => {}}
                              />
                            </Box>                          

                            <Box p={2}>
                              <TextBox
                                label="Email Address"
                                type="text"
                                value={this.state.emergencyContactEmail?this.state.emergencyContactEmail:""}
                                onChange={event => {
                                  const { value } = event.target;
                                  this.setInputValue("emergencyContactEmail", value);
                                }}
                                onKeyDown={(e) => {}}
                              />
                            </Box>                          

                            <Box p={2}>
                              <TextBox
                                label="Relationship to Employee"
                                type="text"
                                value={this.state.emergencyContactRelation?this.state.emergencyContactRelation:""}
                                onChange={event => {
                                  const { value } = event.target;
                                  this.setInputValue("emergencyContactRelation", value);
                                }}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
                          </Box>

                          <SubmitButton
                            text={this.state.newContact?"Submit New Contact":"Save Contact Updates"}
                            onClick={() => {
                              if (this.state.newContact === true){
                                this.addNewEmergencyContact()
                              } else {
                                this.saveEmergencyContactUpdates()
                              }
                              this.setInputValue("addEditEmergencyContactPopup",false)
                            }}
                          />

                          <SubmitButton
                            text="Close"
                            onClick={() => {
                              this.setInputValue("addEditEmergencyContactPopup",false)
                            }}
                          />
                        </Box>
                      }
                    />

                </div>
              </div>
            </div>
        )
    }
}

export default HRBasicDetails