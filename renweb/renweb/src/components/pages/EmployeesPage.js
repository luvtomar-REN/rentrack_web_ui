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
import { emailValidate, phoneValidate } from "../common/inputValidationHelpers";
import Collapsible from "../reusableComponents/Collapsible";
import { withStyles } from "@material-ui/core/styles";
import { red } from "@material-ui/core/colors";

class Employees extends React.Component {
    constructor(props){
        super(props);
        this._isMounted = false;
        this.state= {
          loadedDetails: false,
          largeScreen: true,

          //router call state variables
          allEmployees:[],
          allDepartments:[],
          allPositions:[],
          allLocations:[],
          allSupervisors:[],
          allCellPhoneModels:[],
          allComputerModels:[],
          allVoipPhoneModels:[],
          allEmployeeSecurityLevels:[],
          allBackupTypes:[],
          allEmployeeStatuses:[],
          trainingList:[],

          //employees table state variables
          employeesColumns:[
              {
                  Header: "Name",
                  accessor: "fullName",
              },
              {
                  Header: "Delete",
                  accessor: "delete",
              },
          ],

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

          //edit / add employee state variables
          newEmployee: false,
          editEmployeePopUpOpen: false,
          selectedEmployeeIndex: -1,
          selectedEmployeeId:-1,
          selectedEmployeeFirstName: "",
          selectedEmployeeLastName: "",
          selectedEmployeeWorkEmail: "",
          selectedEmployeeWorkPhone: "",
          selectedEmployeeOriginalStatusName:"",
          selectedEmployeeStatusName:"",
          selectedEmployeeStartDate:"",
          selectedEmployeePersonalEmail: "",
          selectedEmployeePersonalPhone: "",
          selectedEmployeeAddressSuite: "",
          selectedEmployeeAddressStreet2: "",
          selectedEmployeeAddressCity: "",
          selectedEmployeeAddressStateProvince: "",
          selectedEmployeeAddressCountry: "",
          selectedEmployeeAddressPostal: "",
          selectedEmployeeAddressStreet1: "",
          selectedEmployeeDepartment:{},
          selectedEmployeeSupervisor:{},
          selectedEmployeePosition:{},
          selectedEmployeePositionName:"",
          selectedEmployeeLocation:{},
          selectedEmployeeEmergencyContacts:[],
          selectedEmployeeAssignedResourcesCellSerialNum:"",
          selectedEmployeeAssignedResourcesVoipSerialNum:"",
          selectedEmployeeAssignedResourcesCompSerialNum:"",
          selectedEmployeeAssignedResourcesMonitorNum:"",
          selectedEmployeeAssignedResourcesLockerNum:"",
          selectedEmployeeAssignedResourcesLockerComb:"",
          selectedEmployeeAssignedResourcesBadgeNum:"",
          selectedEmployeeAssignedResourcesBenchLoc:"",
          selectedEmployeeAssignedResourcesCubicleLoc:"",
          selectedEmployeeAssignedResourcesCellModel:"",
          selectedEmployeeAssignedResourcesVoipModel:"",
          selectedEmployeeAssignedResourcesCompModel:"",
          selectedEmployeeAssignedResourcesOriginalCellSerialNum:"",
          selectedEmployeeAssignedResourcesOriginalVoipSerialNum:"",
          selectedEmployeeAssignedResourcesOriginalCompSerialNum:"",
          selectedEmployeeAssignedResourcesOriginalMonitorNum:"",
          selectedEmployeeAssignedResourcesOriginalLockerNum:"",
          selectedEmployeeAssignedResourcesOriginalLockerComb:"",
          selectedEmployeeAssignedResourcesOriginalBadgeNum:"",
          selectedEmployeeAssignedResourcesOriginalBenchLoc:"",
          selectedEmployeeAssignedResourcesOriginalCubicleLoc:"",
          selectedEmployeeAssignedResourcesOriginalCellModel:"",
          selectedEmployeeAssignedResourcesOriginalVoipModel:"",
          selectedEmployeeAssignedResourcesOriginalCompModel:"",

          //list of resources to assign state variables
          selectedEmployeeResourcesAssignedWebexTeams:false,
          selectedEmployeeResourcesAssignedWebexMeetings:false,
          selectedEmployeeResourcesAssignedApAccess:false,
          selectedEmployeeResourcesAssignedNetsuiteAdminLevelAccess:false,
          selectedEmployeeResourcesAssignedNetsuiteWarehouseLevelAccess:false,
          selectedEmployeeResourcesAssignedMicrosoftOffice:false,
          selectedEmployeeResourcesAssignedGit:false,
          selectedEmployeeResourcesAssignedMicrosoftSqlServerManagementStudio:false,
          selectedEmployeeResourcesAssignedPutty:false,
          selectedEmployeeResourcesAssignedVisualStudioCSharp:false,
          selectedEmployeeResourcesAssignedVisualStudioCode:false,
          selectedEmployeeResourcesAssignedWireshark:false,
          selectedEmployeeResourcesAssignedLocker:false,
          selectedEmployeeResourcesAssignedVoipUSBHeadset:false,
          selectedEmployeeResourcesAssignedVoipBluetoothEarpiece:false,
          selectedEmployeeResourcesAssignedVoipPhone:false,
          selectedEmployeeResourcesAssignedCellPhone:false,
          selectedEmployeeResourcesAssignedAdditionalMonitor:false,
          selectedEmployeeResourcesAssignedBenchSpace:false,
          selectedEmployeeResourcesAssignedChair:false,
          selectedEmployeeResourcesAssignedCubicle:false,
          selectedEmployeeResourcesAssignedDESolderingTools:false,
          selectedEmployeeResourcesAssignedHandTools:false,
          selectedEmployeeResourcesAssignedHotAirBlower:false,
          selectedEmployeeResourcesAssignedMagLight:false,
          selectedEmployeeResourcesAssignedMicroscope:false,
          selectedEmployeeResourcesAssignedSolderingIron:false,
          selectedEmployeeResourcesAssignedAdobeCreativeCloud:false,
          selectedEmployeeResourcesAssignedAdobeSign:false,
          selectedEmployeeResourcesAssignedLucidChart:false,

          selectedEmployeeTrainingRecords:[],
          selectedEmployeeTrainingRecordsLoaded: false,
          selectedEmployeeSecurityRecords:[],
          selectedEmployeeSecurityRecordsLoaded: false,

          //security records table
          securityRecordsColumns:[
            {
              Header: "Security Reference",
              accessor: "reference",
            },
            {
              Header: "Expiry Date",
              accessor: "expiryDate",
            },
            {
              Header: "Security Level",
              accessor: "securityLevel.name",
            },
            {
              Header: "PDF",
              accessor: "msa_file",
            },
          ],

          //security record edit / add menu
          showSecurityRecordEditMenu: false,
          selectedEmployeeSecurityRecordIndex: -1,
          selectedEmployeeSecurityRecordExpiryDate: "",
          selectedEmployeeSecurityRecordSecurityReference: "",
          selectedEmployeeSecurityRecordSecurityLevel: "",
          selectedEmployeeSecurityRecordSecurityLevelId: -1,
          newSecurityRecord: false,
          confirmSecurityRecordDeletePopup: false,
          securityRecordIndexToDelete:-1,
          securityPDFToUpload: undefined,
          selectedEmployeeSecurityRecordOID:-1,

          //training records table
          trainingRecordsColumns:[
            {
              Header: "Record Name",
              accessor: "record.name",
            },
            {
              Header: "Last Completed",
              accessor: "lastCompleted",
            },
            {
              Header: "Position",
              accessor: "record.position.name",
            },
            {
              Header: "PDF",
              accessor: "msa_file",
            },
          ],

          //training record add / edit menu
          showTrainingRecordEditMenu: false,
          selectedEmployeeTrainingRecordIndex: -1,
          selectedEmployeeTrainingRecordId: -1,
          selectedEmployeeTrainingRecordLastCompleted: "",
          selectedEmployeeTrainingRecordGrade: "",
          selectedEmployeeTrainingRecordName: "",
          selectedEmployeeTrainingRecordNameOriginal: "",
          selectedEmployeeTrainingRecordPositionId: -1,
          selectedEmployeeTrainingRecordOID: -1,
          newTrainingRecord: false,
          confirmTrainingRecordDeletePopup: false,
          trainingRecordIndexToDelete:-1,
          trainingPDFToUpload: undefined,

          //removing employee
          confirmEmployeeRemovalPopUp: false,
          employeeIndexToRemove: -1,

          //filters
          departmentFilter: "",
          supervisorFilter: "",

          //new / edit emergency contact state variables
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
          selectedEmployeeEmergencyContacts:[],
        }
        this.handleInputChange = this.handleInputChange.bind(this);
        this.removeEmployee = this.removeEmployee.bind(this);
        this.deleteEC = this.deleteEC.bind(this);
    }

    async componentDidMount() {
        this._isMounted = true;
        this.updateDimensions();
        this.removeTrainingSecurityLocalFiles();
        window.addEventListener("resize", this.updateDimensions.bind(this));
        await this.getEmployees(0, 30, ["", "", ""]);
        await this.getDepartments();
        await this.getPositions();
        await this.getLocations();
        await this.getSupervisors();
        await this.getCellPhoneModels();
        await this.getCompModels();
        await this.getVoipPhoneModels();
        await this.getEmployeeSecurityLevels();
        await this.getBackupTypes();
        await this.getAllEmployeeStatuses();
        this._isMounted && this.setState({
            loadedDetails: true,
        });
    }

    async componentWillUnmount() {
      this._isMounted = false;
      window.removeEventListener("resize", this.updateDimensions.bind(this));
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
                employeeID: this.state.selectedEmployeeId,
            })
          });
    
          let result = await res.json();
  
          if (result.employee && result.success === true) {
            this.setInputValue("selectedEmployeeEmergencyContacts",result.employee.emergencyContacts?result.employee.emergencyContacts:[])
          } else if (result && result.success === false) {
            console.log(result.msg);
          }
        } catch (e) {
          console.log(e);
        }
    }

    async assignAutoBotReportsToEmployee(employeeId, reports){
     try {
            let res = await fetch("/assignAutoBotReportsToEmployee", {
              method: "post",
              headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                employeeId: employeeId,
                reportNames: reports,
              }),
            });

          let result = await res.json();
          
          //Not sure if we need to do anything here yet.
        
        } catch (e) {
          console.log(e);
        }
    }

    async deleteAutoBotReportAssignments(employeeId, reports){
     try {
            let res = await fetch("/deleteAutoBotReportAssignments", {
              method: "post",
              headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                employeeId: employeeId,
                reportNames: reports,
              }),
            });

          let result = await res.json();
          
          //Not sure if we need to do anything here yet.
        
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
          }),
        });

      let result = await res.json();
      
      if (result.employees && result.success === true) {
          this._isMounted && this.setState({ allEmployees: result.employees, pageCount: Math.ceil(result.total / pageSize) });
          console.log(result.total)
          console.log(this.state.pageCount)
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
      this.setState({ loadingTable: false });
    }

    async getDepartments(){
      try {
        let res = await fetch("/getDepartments", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();

        if (result.departments && result.success === true) {
          this._isMounted && this.setState({ allDepartments: result.departments });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getPositions(){
      try {
        let res = await fetch("/getPositions", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.positions && result.success === true) {
          this._isMounted && this.setState({ allPositions: result.positions });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getLocations(){
      try {
        let res = await fetch("/getLocations", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.locations && result.success === true) {
          this._isMounted && this.setState({ allLocations: result.locations });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getSupervisors(){
      try {
        let res = await fetch("/getSupervisors", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.supervisors && result.success === true) {
          this._isMounted && this.setState({ allSupervisors: result.supervisors });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getCompModels(){
      try {
        let res = await fetch("/getCompModels", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.computerModels && result.success === true) {
          this._isMounted && this.setState({ allComputerModels: result.computerModels });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getVoipPhoneModels(){
      try {
        let res = await fetch("/getVoipPhoneModels", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.voipPhoneModels && result.success === true) {
          this._isMounted && this.setState({ allVoipPhoneModels: result.voipPhoneModels });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getCellPhoneModels(){
      try {
        let res = await fetch("/getCellPhoneModels", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.cellPhoneModels && result.success === true) {
          this._isMounted && this.setState({ allCellPhoneModels: result.cellPhoneModels });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getEmployeeSecurityLevels(){
      try {
        let res = await fetch("/getEmployeeSecurityLevels", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.securityLevels && result.success === true) {
          this._isMounted && this.setState({ allEmployeeSecurityLevels: result.securityLevels });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getBackupTypes(){
      try {
        let res = await fetch("/getBackupTypes", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.backupTypes && result.success === true) {
          this._isMounted && this.setState({ allBackupTypes: result.backupTypes });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getAllTraining(){
      try {
        let res = await fetch("/getAllTraining", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            positionName: this.state.selectedEmployeePositionName.replace("'","''")
          })
        });
  
        let result = await res.json();
        if (result.trainingList && result.success === true) {
          this._isMounted && this.setState({ trainingList: result.trainingList });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getAllEmployeeStatuses(){
      try {
        let res = await fetch("/getAllEmployeeStatuses", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.employeeStatuses && result.success === true) {
          this._isMounted && this.setState({ allEmployeeStatuses: result.employeeStatuses });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async updateEmployeeResourcesAssigned(){
      let valid = true
      if (valid === false) {
        alertService.error("There's at least one issue with the list of resources assigned to the selected employee.")
      } else {
        try {
          let res = await fetch("/updateEmployeeResourcesAssigned", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              employeeID: this.state.allEmployees[this.state.selectedEmployeeIndex].id,
              webexTeams: this.state.selectedEmployeeResourcesAssignedWebexTeams,
              webexMeetings: this.state.selectedEmployeeResourcesAssignedWebexMeetings,
              apAccess: this.state.selectedEmployeeResourcesAssignedApAccess,
              netsuiteAdminLevelAccess: this.state.selectedEmployeeResourcesAssignedNetsuiteAdminLevelAccess,
              netsuiteWarehouseLevelAccess: this.state.selectedEmployeeResourcesAssignedNetsuiteWarehouseLevelAccess,
              microsoftOffice: this.state.selectedEmployeeResourcesAssignedMicrosoftOffice,
              git: this.state.selectedEmployeeResourcesAssignedGit,
              microsoftSqlServerManagementStudio: this.state.selectedEmployeeResourcesAssignedMicrosoftSqlServerManagementStudio,
              putty: this.state.selectedEmployeeResourcesAssignedPutty,
              visualStudioCSharp: this.state.selectedEmployeeResourcesAssignedVisualStudioCSharp,
              visualStudioCode: this.state.selectedEmployeeResourcesAssignedVisualStudioCode,
              wireshark: this.state.selectedEmployeeResourcesAssignedWireshark,
              locker: this.state.selectedEmployeeResourcesAssignedLocker,
              voipUSBHeadset: this.state.selectedEmployeeResourcesAssignedVoipUSBHeadset,
              voipBluetoothEarpiece: this.state.selectedEmployeeResourcesAssignedVoipBluetoothEarpiece,
              voipPhone: this.state.selectedEmployeeResourcesAssignedVoipPhone,
              cellPhone: this.state.selectedEmployeeResourcesAssignedCellPhone,
              additionalMonitor: this.state.selectedEmployeeResourcesAssignedAdditionalMonitor,
              benchSpace: this.state.selectedEmployeeResourcesAssignedBenchSpace,
              chair: this.state.selectedEmployeeResourcesAssignedChair,
              cubicle: this.state.selectedEmployeeResourcesAssignedCubicle,
              deSolderingTools: this.state.selectedEmployeeResourcesAssignedDESolderingTools,
              handTools: this.state.selectedEmployeeResourcesAssignedHandTools,
              hotAirBlower: this.state.selectedEmployeeResourcesAssignedHotAirBlower,
              magLight: this.state.selectedEmployeeResourcesAssignedMagLight,
              microscope: this.state.selectedEmployeeResourcesAssignedMicroscope,
              solderingIron: this.state.selectedEmployeeResourcesAssignedSolderingIron,
              adobeCreativeCloud: this.state.selectedEmployeeResourcesAssignedAdobeCreativeCloud,
              adobeSign: this.state.selectedEmployeeResourcesAssignedAdobeSign,
              lucidChart: this.state.selectedEmployeeResourcesAssignedLucidChart,
              statusName: this.state.selectedEmployeeStatusName,
              originalStatusName: this.state.selectedEmployeeOriginalStatusName,
              firstName: this.state.selectedEmployeeFirstName,
              lastName: this.state.selectedEmployeeLastName,
            })
          });
    
          let result = await res.json();
  
          if (result.success === true) {
            alertService.success("Successfully updated the list of assigned resources for the selected employee.")
            this.getEmployees(0, 30, [this.state.departmentFilter, this.state.supervisorFilter, this.state.locationFilter])
          } else if (result && result.success === false) {
            console.log(result.msg);
          }
        } catch (e) {
          console.log(e);
        }
      }
    }

    async updateEmployeeAssignedResources(){
      let valid = true
      if (this.state.selectedEmployeeAssignedResourcesCellSerialNum === "" || !this.state.selectedEmployeeAssignedResourcesCellSerialNum){
        alertService.error("The cell phone serial number cannot be empty.")
        valid = false
      }
      if (this.state.selectedEmployeeAssignedResourcesCellModel === "" || !this.state.selectedEmployeeAssignedResourcesCellModel){
        alertService.error("The cell phone model cannot be empty.")
        valid = false
      }
      if (this.state.selectedEmployeeAssignedResourcesVoipSerialNum === "" || !this.state.selectedEmployeeAssignedResourcesVoipSerialNum){
        alertService.error("The voip phone serial number cannot be empty.")
        valid = false
      }
      if (this.state.selectedEmployeeAssignedResourcesVoipModel === "" || !this.state.selectedEmployeeAssignedResourcesVoipModel){
        alertService.error("The voip phone model cannot be empty.")
        valid = false
      }
      if (this.state.selectedEmployeeAssignedResourcesCompSerialNum === "" || !this.state.selectedEmployeeAssignedResourcesCompSerialNum){
        alertService.error("The computer serial number cannot be empty.")
        valid = false
      }
      if (this.state.selectedEmployeeAssignedResourcesCompModel === "" || !this.state.selectedEmployeeAssignedResourcesCompModel){
        alertService.error("The computer model cannot be empty.")
        valid = false
      }
      if (valid === false) {
        alertService.error("There's at least one issue with the updated employee assigned resources details.")
      } else {
        try {
          let res = await fetch("/updateEmployeeAssignedResources", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              employeeID: this.state.allEmployees[this.state.selectedEmployeeIndex].id,
              assignedResourcesCellSerialNum: this.state.selectedEmployeeAssignedResourcesCellSerialNum,
              assignedResourcesVoipSerialNum: this.state.selectedEmployeeAssignedResourcesVoipSerialNum,
              assignedResourcesCompSerialNum: this.state.selectedEmployeeAssignedResourcesCompSerialNum,
              assignedResourcesMonitorNum: this.state.selectedEmployeeAssignedResourcesMonitorNum,
              assignedResourcesLockerNum: this.state.selectedEmployeeAssignedResourcesLockerNum,
              assignedResourcesLockerComb: this.state.selectedEmployeeAssignedResourcesLockerComb,
              assignedResourcesBadgeNum: this.state.selectedEmployeeAssignedResourcesBadgeNum,
              assignedResourcesBenchLoc: this.state.selectedEmployeeAssignedResourcesBenchLoc,
              assignedResourcesCubicleLoc: this.state.selectedEmployeeAssignedResourcesCubicleLoc,
              assignedResourcesCellModel: this.state.selectedEmployeeAssignedResourcesCellModel,
              assignedResourcesVoipModel: this.state.selectedEmployeeAssignedResourcesVoipModel,
              assignedResourcesCompModel: this.state.selectedEmployeeAssignedResourcesCompModel,
              assignedResourcesOriginalCellSerialNum: this.state.selectedEmployeeAssignedResourcesOriginalCellSerialNum,
              assignedResourcesOriginalVoipSerialNum: this.state.selectedEmployeeAssignedResourcesOriginalVoipSerialNum,
              assignedResourcesOriginalCompSerialNum: this.state.selectedEmployeeAssignedResourcesOriginalCompSerialNum,
              assignedResourcesOriginalMonitorNum: this.state.selectedEmployeeAssignedResourcesOriginalMonitorNum,
              assignedResourcesOriginalLockerNum: this.state.selectedEmployeeAssignedResourcesOriginalLockerNum,
              assignedResourcesOriginalLockerComb: this.state.selectedEmployeeAssignedResourcesOriginalLockerComb,
              assignedResourcesOriginalBadgeNum: this.state.selectedEmployeeAssignedResourcesOriginalBadgeNum,
              assignedResourcesOriginalBenchLoc: this.state.selectedEmployeeAssignedResourcesOriginalBenchLoc,
              assignedResourcesOriginalCubicleLoc: this.state.selectedEmployeeAssignedResourcesOriginalCubicleLoc,
              assignedResourcesOriginalCellModel: this.state.selectedEmployeeAssignedResourcesOriginalCellModel,
              assignedResourcesOriginalVoipModel: this.state.selectedEmployeeAssignedResourcesOriginalVoipModel,
              assignedResourcesOriginalCompModel: this.state.selectedEmployeeAssignedResourcesOriginalCompModel,
            })
          });
    
          let result = await res.json();
  
          if (result.success === true) {
            alertService.success("Successfully updated the assigned resources details of the selected employee.")
            this.updateEmployeeResourcesAssigned()
          } else if (result && result.success === false) {
            console.log(result.msg);
          }
        } catch (e) {
          console.log(e);
        }
      }
    }

    async updateEmployeeDetails(){
      let valid = true
      if (!emailValidate(this.state.selectedEmployeeWorkEmail)){
        alertService.error("Invalid format for updated work email.")
        valid = false
      }
      if (!phoneValidate(this.state.selectedEmployeeWorkPhone)){
        alertService.error("Invalid format for updated work phone number.")
        valid = false
      }
      if (!emailValidate(this.state.selectedEmployeePersonalEmail)){
        alertService.error("Invalid format for updated personal email.")
        valid = false
      }
      if (!phoneValidate(this.state.selectedEmployeePersonalPhone)){
        alertService.error("Invalid format for updated personal phone number.")
        valid = false
      }
      if (this.state.selectedEmployeeStatusName === ""){
        alertService.error("The employee status is required.")
        valid = false
      }
      if (this.state.selectedEmployeeDepartment === ""){
        alertService.error("The employee department is required.")
        valid = false
      }
      if (this.state.selectedEmployeeSupervisor === ""){
        alertService.error("The employee must have a supervisor.")
        valid = false
      }
      if (this.state.selectedEmployeePositionName === ""){
        alertService.error("The employee position name is required.")
        valid = false
      }
      if (this.state.selectedEmployeeLocation === ""){
        alertService.error("The employee's location is required.")
        valid = false
      }
      if (valid === false) {
        alertService.error("There's at least one issue with the updated employee details.")
      } else {
        try {
          let res = await fetch("/updateEmployeeDetails", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              employeeID: this.state.allEmployees[this.state.selectedEmployeeIndex].id,
              addressID: this.state.allEmployees[this.state.selectedEmployeeIndex].homeAddress?this.state.allEmployees[this.state.selectedEmployeeIndex].homeAddress.id:-1,
              firstName: this.state.selectedEmployeeFirstName,
              lastName: this.state.selectedEmployeeLastName,
              statusName: this.state.selectedEmployeeStatusName,
              originalStatusName: this.state.selectedEmployeeOriginalStatusName,
              departmentName: this.state.selectedEmployeeDepartment,
              supervisorName: this.state.selectedEmployeeSupervisor,
              positionName: this.state.selectedEmployeePositionName.replace("'","''"),
              locationName: this.state.selectedEmployeeLocation,
              workEmail: this.state.selectedEmployeeWorkEmail,
              workPhone: this.state.selectedEmployeeWorkPhone,
              personalEmail: this.state.selectedEmployeePersonalEmail,
              personalPhone: this.state.selectedEmployeePersonalPhone,
              suite: this.state.selectedEmployeeAddressSuite.replace("'","''"),
              street1: this.state.selectedEmployeeAddressStreet1.replace("'","''"),
              street2: this.state.selectedEmployeeAddressStreet2.replace("'","''"),
              city: this.state.selectedEmployeeAddressCity,
              stateProvince: this.state.selectedEmployeeAddressStateProvince,
              country: this.state.selectedEmployeeAddressCountry,
              postalCode: this.state.selectedEmployeeAddressPostal,
            })
          });
    
          let result = await res.json();
  
          if (result.success === true) {
            alertService.success("Successfully updated the details of the selected employee.")
            this.updateEmployeeAssignedResources()
          } else if (result && result.success === false) {
            console.log(result.msg);
          }
        } catch (e) {
          console.log(e);
        }
      }
    }

    removeEmployee(index){
      this.setInputValue("employeeIndexToRemove", index)
      this.setInputValue("confirmEmployeeRemovalPopUp", true)
    }

    async removeThisEmployee(){
      try {
        let res = await fetch("/removeThisEmployee", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            employeeID: this.state.allEmployees[this.state.selectedEmployeeIndex].id,
            addressID: this.state.allEmployees[this.state.selectedEmployeeIndex].homeAddress.id,
          })
        });
  
        let result = await res.json();

        if (result.success === true) {
          alertService.success("Successfully removed the selected employee and their details.")
          this.getEmployees(0, 30, [this.state.departmentFilter, this.state.supervisorFilter, this.state.locationFilter])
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
        },
        () => {
          if (property === "departmentFilter" || property === "supervisorFilter" || property === "locationFilter"){
            this.applyEmployeeFilters()
          }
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
        },
        );
    }

    applyEmployeeFilters(){
      this.getEmployees(0, 30, [this.state.departmentFilter,this.state.supervisorFilter,this.state.locationFilter]);
    }

    async selectEmployee(index){
      this.setInputValue("editEmployeePopUpOpen", true)
      this.setInputValue("selectedEmployeeIndex", index)
      this.setInputValue("selectedEmployeeId", this.state.allEmployees[index].id)
      this.setInputValue("selectedEmployeeFirstName", this.state.allEmployees[index].firstName)
      this.setInputValue("selectedEmployeeLastName", this.state.allEmployees[index].lastName)
      this.setInputValue("selectedEmployeeStatusName", this.state.allEmployees[index].status?this.state.allEmployees[index].status.name:"")
      this.setInputValue("selectedEmployeeStartDate", this.state.allEmployees[index].startDate?this.state.allEmployees[index].startDate:"")
      this.setInputValue("selectedEmployeeOriginalStatusName", this.state.allEmployees[index].status?this.state.allEmployees[index].status.name:"")
      this.setInputValue("selectedEmployeeDepartment", this.state.allEmployees[index].department.name)
      this.setInputValue("selectedEmployeeSupervisor", this.state.allEmployees[index].supervisor?this.state.allEmployees[index].supervisor.name:"")
      this.setInputValue("selectedEmployeePosition", this.state.allEmployees[index].position)
      this.setInputValue("selectedEmployeePositionName", this.state.allEmployees[index].position.name)
      this.setInputValue("selectedEmployeeLocation", this.state.allEmployees[index].location.name)
      this.setInputValue("selectedEmployeeWorkEmail", this.state.allEmployees[index].workEmail)
      this.setInputValue("selectedEmployeeWorkPhone", this.state.allEmployees[index].workPhone)
      this.setInputValue("selectedEmployeePersonalEmail", this.state.allEmployees[index].personalEmail?this.state.allEmployees[index].personalEmail:"")
      this.setInputValue("selectedEmployeePersonalPhone", this.state.allEmployees[index].personalPhone?this.state.allEmployees[index].personalPhone:"")
      this.setInputValue("selectedEmployeeAddressSuite", this.state.allEmployees[index].homeAddress?this.state.allEmployees[index].homeAddress.suite:"")
      this.setInputValue("selectedEmployeeAddressStreet1", this.state.allEmployees[index].homeAddress?this.state.allEmployees[index].homeAddress.street1:"")
      this.setInputValue("selectedEmployeeAddressStreet2", this.state.allEmployees[index].homeAddress?this.state.allEmployees[index].homeAddress.street2:"")
      this.setInputValue("selectedEmployeeAddressCity", this.state.allEmployees[index].homeAddress?this.state.allEmployees[index].homeAddress.city:"")
      this.setInputValue("selectedEmployeeAddressStateProvince", this.state.allEmployees[index].homeAddress?this.state.allEmployees[index].homeAddress.stateProvince:"")
      this.setInputValue("selectedEmployeeAddressCountry", this.state.allEmployees[index].homeAddress?this.state.allEmployees[index].homeAddress.country:"")
      this.setInputValue("selectedEmployeeAddressPostal", this.state.allEmployees[index].homeAddress?this.state.allEmployees[index].homeAddress.postal:"")
      this.setInputValue("selectedEmployeeEmergencyContacts", this.state.allEmployees[index].emergencyContacts?this.state.allEmployees[index].emergencyContacts:[])
      this.setInputValue("selectedEmployeeAssignedResourcesCellSerialNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.cellSerialNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesVoipSerialNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.voipSerialNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesCompSerialNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.compSerialNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesMonitorNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.monitorNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesLockerNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.lockerNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesLockerComb", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.lockerComb:"")
      this.setInputValue("selectedEmployeeAssignedResourcesBadgeNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.badgeNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesBenchLoc", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.benchLoc:"")
      this.setInputValue("selectedEmployeeAssignedResourcesCubicleLoc", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.cubicleLoc:"")
      this.setInputValue("selectedEmployeeAssignedResourcesCellModel", this.state.allEmployees[index].assignedResources?
      (this.state.allEmployees[index].assignedResources.cellModel?this.state.allEmployees[index].assignedResources.cellModel.name:""):"")
      this.setInputValue("selectedEmployeeAssignedResourcesVoipModel", this.state.allEmployees[index].assignedResources?
      (this.state.allEmployees[index].assignedResources.voipModel?this.state.allEmployees[index].assignedResources.voipModel.name:""):"")
      this.setInputValue("selectedEmployeeAssignedResourcesCompModel", this.state.allEmployees[index].assignedResources?
      (this.state.allEmployees[index].assignedResources.compModel?this.state.allEmployees[index].assignedResources.compModel.name:""):"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalCellSerialNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.cellSerialNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalVoipSerialNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.voipSerialNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalCompSerialNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.compSerialNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalMonitorNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.monitorNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalLockerNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.lockerNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalLockerComb", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.lockerComb:"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalBadgeNum", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.badgeNum:"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalBenchLoc", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.benchLoc:"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalCubicleLoc", this.state.allEmployees[index].assignedResources?this.state.allEmployees[index].assignedResources.cubicleLoc:"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalCellModel", this.state.allEmployees[index].assignedResources?
      (this.state.allEmployees[index].assignedResources.cellModel?this.state.allEmployees[index].assignedResources.cellModel.name:""):"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalVoipModel", this.state.allEmployees[index].assignedResources?
      (this.state.allEmployees[index].assignedResources.voipModel?this.state.allEmployees[index].assignedResources.voipModel.name:""):"")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalCompModel", this.state.allEmployees[index].assignedResources?
      (this.state.allEmployees[index].assignedResources.compModel?this.state.allEmployees[index].assignedResources.compModel.name:""):"")
      this.getAllTraining()
      let emp = this.state.allEmployees[index]
      this._isMounted && this.setState({
        selectedEmployeeTrainingRecordsLoaded: true,
      })
      if (emp.trainingRecords){
        let trainingRecs = emp.trainingRecords
        let trainingRecsUpdated = emp.trainingRecords
        for (let j = 0; j < trainingRecs.length; j++) {
          let rec = trainingRecs[j]
          if (rec.oid){
            let res = await fetch("/getTrainingPDF", {
              method: "POST",
              headers: {
                'Content-Type':'application/json',
              },
              body: JSON.stringify({OID: rec.oid})
            })
            trainingRecsUpdated[j] = {oid: parseInt(rec.oid), lastCompleted: rec.lastCompleted, grade: rec.grade, record: rec.record, msa_file: 'trainingPDF_' + rec.oid.toString() + '.PDF'}
          } else {
            trainingRecsUpdated[j] = {oid: parseInt(rec.oid), lastCompleted: rec.lastCompleted, grade: rec.grade, record: rec.record, msa_file: ''}
          }
        }
        this._isMounted && this.setState({
          selectedEmployeeTrainingRecords: trainingRecsUpdated,
        })
      }
      this._isMounted && this.setState({
        selectedEmployeeSecurityRecordsLoaded: true,
      })
      if (emp.securityRecords){
        let securityRecs = emp.securityRecords
        let securityRecsUpdated = emp.securityRecords
        for (let j = 0; j < securityRecs.length; j++) {
          let rec = securityRecs[j]
          if (rec.oid){
            let res = await fetch("/getSecurityPDF", {
              method: "POST",
              headers: {
                'Content-Type':'application/json',
              },
              body: JSON.stringify({OID: rec.oid})
            })
            securityRecsUpdated[j] = {oid: parseInt(rec.oid), expiryDate: rec.expiryDate, reference: rec.reference, securityLevel: rec.securityLevel, msa_file: 'securityPDF_' + rec.oid.toString() + '.PDF'}
          } else {
            securityRecsUpdated[j] = {oid: parseInt(rec.oid), expiryDate: rec.expiryDate, reference: rec.reference, securityLevel: rec.securityLevel, msa_file: ''}
          }
        }
        this._isMounted && this.setState({
          selectedEmployeeSecurityRecords: securityRecsUpdated,
        })
      }
    }

    closeSelectedEmployee(){
      this.removeTrainingSecurityLocalFiles();
      this.setInputValue("editEmployeePopUpOpen",false)
      this.setInputValue("selectedEmployeeIndex", -1)
      this.setInputValue("selectedEmployeeId", -1)
      this.setInputValue("selectedEmployeeFirstName", "")
      this.setInputValue("selectedEmployeeLastName", "")
      this.setInputValue("selectedEmployeeStatusName", "")
      this.setInputValue("selectedEmployeeStartDate", "")
      this.setInputValue("selectedEmployeeOriginalStatusName", "")
      this.setInputValue("selectedEmployeeDepartment", "")
      this.setInputValue("selectedEmployeeSupervisor", "")
      this.setInputValue("selectedEmployeePosition", {})
      this.setInputValue("selectedEmployeePositionName", "")
      this.setInputValue("selectedEmployeeLocation", "")
      this.setInputValue("selectedEmployeeWorkEmail", "")
      this.setInputValue("selectedEmployeeWorkPhone", "")
      this.setInputValue("selectedEmployeePersonalEmail", )
      this.setInputValue("selectedEmployeePersonalPhone", "")
      this.setInputValue("selectedEmployeeAddressSuite", "")
      this.setInputValue("selectedEmployeeAddressStreet1", "")
      this.setInputValue("selectedEmployeeAddressStreet2", "")
      this.setInputValue("selectedEmployeeAddressCity", "")
      this.setInputValue("selectedEmployeeAddressStateProvince", "")
      this.setInputValue("selectedEmployeeAddressCountry", "")
      this.setInputValue("selectedEmployeeAddressPostal", "")
      this.setInputValue("selectedEmployeeEmergencyContacts",[])
      this.setInputValue("selectedEmployeeAssignedResourcesCellSerialNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesVoipSerialNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesCompSerialNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesMonitorNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesLockerNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesLockerComb", "")
      this.setInputValue("selectedEmployeeAssignedResourcesBadgeNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesBenchLoc", "")
      this.setInputValue("selectedEmployeeAssignedResourcesCubicleLoc", "")
      this.setInputValue("selectedEmployeeAssignedResourcesCellModel", "")
      this.setInputValue("selectedEmployeeAssignedResourcesVoipModel", "")
      this.setInputValue("selectedEmployeeAssignedResourcesCompModel", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalCellSerialNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalVoipSerialNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalCompSerialNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalMonitorNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalLockerNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalLockerComb", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalBadgeNum", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalBenchLoc", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalCubicleLoc", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalCellModel", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalVoipModel", "")
      this.setInputValue("selectedEmployeeAssignedResourcesOriginalCompModel", "")
      this.setInputValue("trainingPDFToUpload", undefined)
      this.setInputValue("securityPDFToUpload", undefined)
      this.setInputValue("selectedEmployeeSecurityRecords",[])
      this.setInputValue("selectedEmployeeTrainingRecords",[])
      this.setInputValue("selectedEmployeeTrainingRecordsLoaded",false)
      this.setInputValue("selectedEmployeeSecurityRecordsLoaded",false)
    }

    selectSecurityRecord(index){
      this.setInputValue("selectedEmployeeSecurityRecordIndex",index)
      this.setInputValue("selectedEmployeeSecurityRecordExpiryDate",this.state.allEmployees[this.state.selectedEmployeeIndex].securityRecords[index].expiryDate)
      this.setInputValue("selectedEmployeeSecurityRecordSecurityReference",this.state.allEmployees[this.state.selectedEmployeeIndex].securityRecords[index].reference)
      this.setInputValue("selectedEmployeeSecurityRecordSecurityLevel",this.state.allEmployees[this.state.selectedEmployeeIndex].securityRecords[index].securityLevel.name)
      this.setInputValue("selectedEmployeeSecurityRecordSecurityLevelId",this.state.allEmployees[this.state.selectedEmployeeIndex].securityRecords[index].securityLevel.id)
      this.setInputValue("selectedEmployeeSecurityRecordOID",this.state.allEmployees[this.state.selectedEmployeeIndex].securityRecords[index].oid?this.state.allEmployees[this.state.selectedEmployeeIndex].securityRecords[index].oid:-1)
      this.setInputValue('showSecurityRecordEditMenu', true);
    }

    closeSecurityRecord(){
      this.setInputValue("selectedEmployeeSecurityRecordIndex",-1)
      this.setInputValue("selectedEmployeeSecurityRecordExpiryDate","")
      this.setInputValue("selectedEmployeeSecurityRecordSecurityReference","")
      this.setInputValue("selectedEmployeeSecurityRecordSecurityLevel","")
      this.setInputValue("selectedEmployeeSecurityRecordSecurityLevelId",-1)
      this.setInputValue('showSecurityRecordEditMenu', false);
      this.setInputValue('newSecurityRecord', false);
    }

    selectTrainingRecord(index){
      this.setInputValue('showTrainingRecordEditMenu', true);
      this.setInputValue("selectedEmployeeTrainingRecordIndex",index)
      this.setInputValue("selectedEmployeeTrainingRecordId",this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords[index].record.id)
      this.setInputValue("selectedEmployeeTrainingRecordLastCompleted",this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords[index].lastCompleted)
      this.setInputValue("selectedEmployeeTrainingRecordGrade",this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords[index].grade)
      this.setInputValue("selectedEmployeeTrainingRecordName",this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords[index].record.name)
      this.setInputValue("selectedEmployeeTrainingRecordNameOriginal",this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords[index].record.name)
      this.setInputValue("selectedEmployeeTrainingRecordPositionId",this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords[index].record.position.id)
      this.setInputValue("selectedEmployeeTrainingRecordOID",this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords[index].oid?this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords[index].oid:-1)
    }

    selectEmergencyContact(index){
      this.setInputValue("selectedEmergencyContactIndex",index)
      this.setInputValue("emergencyContactFirstName",this.state.selectedEmployeeEmergencyContacts[index].firstName)
      this.setInputValue("emergencyContactLastName",this.state.selectedEmployeeEmergencyContacts[index].lastName)
      this.setInputValue("emergencyContactPhone",this.state.selectedEmployeeEmergencyContacts[index].phone)
      this.setInputValue("emergencyContactEmail",this.state.selectedEmployeeEmergencyContacts[index].email)
      this.setInputValue("emergencyContactRelation",this.state.selectedEmployeeEmergencyContacts[index].relation)
      this.setInputValue("addEditEmergencyContactPopup",true)
    }

    closeEmergencyContact(){
      this.setInputValue("selectedEmergencyContactIndex",-1)
      this.setInputValue("emergencyContactFirstName","")
      this.setInputValue("emergencyContactLastName","")
      this.setInputValue("emergencyContactPhone","")
      this.setInputValue("emergencyContactEmail","")
      this.setInputValue("emergencyContactRelation","")
      this.setInputValue("addEditEmergencyContactPopup",false)
    }

    closeTrainingRecord(){
      this.setInputValue("selectedEmployeeTrainingRecordIndex",-1)
      this.setInputValue("selectedEmployeeTrainingRecordId",-1)
      this.setInputValue("selectedEmployeeTrainingRecordLastCompleted","")
      this.setInputValue("selectedEmployeeTrainingRecordGrade","")
      this.setInputValue("selectedEmployeeTrainingRecordName","")
      this.setInputValue("selectedEmployeeTrainingRecordNameOriginal","")
      this.setInputValue("selectedEmployeeTrainingRecordPositionId",-1)
      this.setInputValue("selectedEmployeeTrainingRecordOID",-1)
      this.setInputValue('showTrainingRecordEditMenu', false);
      this.setInputValue('newTrainingRecord', false);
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

    async saveEmployeeTrainingRecord(){
      try {
        let res = await fetch("/saveEmployeeTrainingRecord", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            employeeID: this.state.selectedEmployeeId,
            trainingRecordID: this.state.selectedEmployeeTrainingRecordId,
            trainingRecordName: this.state.selectedEmployeeTrainingRecordName.replace("'","''"),
            trainingRecordNameOriginal: this.state.selectedEmployeeTrainingRecordNameOriginal.replace("'","''"),
            trainingRecordLastCompleted: this.state.selectedEmployeeTrainingRecordLastCompleted,
            trainingRecordGrade: this.state.selectedEmployeeTrainingRecordGrade,
            trainingRecordPositionId: this.state.selectedEmployeeTrainingRecordPositionId,
          })
        });
  
        let result = await res.json();

        if (result.success === true) {
          alertService.success("Successfully updated the selected training record details of the selected employee.")
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async saveEmployeeSecurityRecord(){
      if (this.state.selectedEmployeeSecurityRecordExpiryDate === ""
      || this.state.selectedEmployeeSecurityRecordSecurityReference === ""
      || this.state.selectedEmployeeSecurityRecordSecurityLevel === ""){
        alertService.error("All fields in the security record form must be filled.")
        return;
      }
      try {
        let res = await fetch("/saveEmployeeSecurityRecord", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            employeeID: this.state.selectedEmployeeId,
            securityLevel: this.state.selectedEmployeeSecurityRecordSecurityLevel,
            securityLevelId: this.state.selectedEmployeeSecurityRecordSecurityLevelId,
            expiryDate: this.state.selectedEmployeeSecurityRecordExpiryDate,
            securityReference: this.state.selectedEmployeeSecurityRecordSecurityReference,
          })
        });
  
        let result = await res.json();

        if (result.success === true) {
          if (this.state.newSecurityRecord){
            alertService.success("Successfully added the new security record details of the selected employee.") 
          } else {
            alertService.success("Successfully updated the selected security record details of the selected employee.")
          }
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async addNewEmployee(){
      try {
        let res = await fetch("/addNewEmployee", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            firstName: this.state.selectedEmployeeFirstName,
            lastName: this.state.selectedEmployeeLastName,
            statusName: this.state.selectedEmployeeStatusName,
            startDate: this.state.selectedEmployeeStartDate,
            departmentName: this.state.selectedEmployeeDepartment,
            supervisorName: this.state.selectedEmployeeSupervisor,
            positionName: this.state.selectedEmployeePositionName.replace("'","''"),
            locationName: this.state.selectedEmployeeLocation,
            workEmail: this.state.selectedEmployeeWorkEmail,
            workPhone: this.state.selectedEmployeeWorkPhone,
            personalEmail: this.state.selectedEmployeePersonalEmail,
            personalPhone: this.state.selectedEmployeePersonalPhone,
            suite: this.state.selectedEmployeeAddressSuite.replace("'","''"),
            street1: this.state.selectedEmployeeAddressStreet1.replace("'","''"),
            street2: this.state.selectedEmployeeAddressStreet2.replace("'","''"),
            city: this.state.selectedEmployeeAddressCity,
            stateProvince: this.state.selectedEmployeeAddressStateProvince,
            country: this.state.selectedEmployeeAddressCountry,
            postalCode: this.state.selectedEmployeeAddressPostal,
            emergencyContacts: this.state.selectedEmployeeEmergencyContacts,
          })
        });
  
        let result = await res.json();

        if (result.success === true) {
          alertService.success("Successfully added the new employee and their details.")
          this.updateEmployeeAssignedResources()
        } else if (result && result.success === false) {
          console.log(result.msg);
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
            firstNameOriginal: this.state.selectedEmployeeEmergencyContacts[this.state.selectedEmergencyContactIndex].firstName,
            lastNameOriginal: this.state.selectedEmployeeEmergencyContacts[this.state.selectedEmergencyContactIndex].lastName,
            phoneOriginal: this.state.selectedEmployeeEmergencyContacts[this.state.selectedEmergencyContactIndex].phone,
            emailOriginal: this.state.selectedEmployeeEmergencyContacts[this.state.selectedEmergencyContactIndex].email,
            relationOriginal: this.state.selectedEmployeeEmergencyContacts[this.state.selectedEmergencyContactIndex].relation,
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
            firstNameOriginal: this.state.selectedEmployeeEmergencyContacts[this.state.emergencyContactIndexToDelete].firstName,
            lastNameOriginal: this.state.selectedEmployeeEmergencyContacts[this.state.emergencyContactIndexToDelete].lastName,
            phoneOriginal: this.state.selectedEmployeeEmergencyContacts[this.state.emergencyContactIndexToDelete].phone,
            emailOriginal: this.state.selectedEmployeeEmergencyContacts[this.state.emergencyContactIndexToDelete].email,
            relationOriginal: this.state.selectedEmployeeEmergencyContacts[this.state.emergencyContactIndexToDelete].relation,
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

    async uploadTrainingPDF(){
      if (!this.state.trainingPDFToUpload) {
        alertService.error("Please upload a training certificate PDF file first");
        return;
      } else {
        var request = new XMLHttpRequest()
        request.open("POST", "/uploadTrainingPDF", true)
        var formData = new FormData();
        formData.append("employeeID", this.state.selectedEmployeeId)
        formData.append("trainingID",this.state.selectedEmployeeTrainingRecordId)
        formData.append("file0", this.state.trainingPDFToUpload, this.state.trainingPDFToUpload.name)
        request.send(formData);
      }
    }

    async uploadSecurityPDF(){
      if (!this.state.securityPDFToUpload) {
        alertService.error("Please upload a security certificate PDF file first");
        return;
      } else {
        var request = new XMLHttpRequest()
        request.open("POST", "/uploadSecurityPDF", true)
        var formData = new FormData();
        formData.append("employeeID", this.state.selectedEmployeeId)
        formData.append("securityLevelID",this.state.selectedEmployeeSecurityRecordSecurityLevelId)
        formData.append("file0", this.state.securityPDFToUpload, this.state.securityPDFToUpload.name)
        request.send(formData);
      }
    }

    async removeTrainingSecurityLocalFiles(){
      try {
        let res = await fetch("/removeTrainingSecurityLocalFiles", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
          })
        });
  
        let result = await res.json();
        if (result.success === false){
          console.log(result.msg)
        } else if (result.success === true){
        }
      } catch (e) {
        console.log(e);
      }
    }

    async removeTrainingPDF(){
      try {
        let res = await fetch("/removeTrainingPDF", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            oid: this.state.selectedEmployeeTrainingRecordOID,
          })
        });
  
        let result = await res.json();
        if (result.success === false){
          console.log(result.msg)
        } else if (result.success === true){
        }
      } catch (e) {
        console.log(e);
      }
    }

    async removeSecurityPDF(){
      try {
        let res = await fetch("/removeSecurityPDF", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            oid: this.state.selectedEmployeeSecurityRecordOID,
          })
        });
  
        let result = await res.json();
        if (result.success === false){
          console.log(result.msg)
        } else if (result.success === true){
        }
      } catch (e) {
        console.log(e);
      }
    }

    render(){
      const RedCheckBox = withStyles({
        root: {
          color: red[400],
          '&$checked': {
            color: red[400],
          },
        },
        checked: {},
      })((props) => <Checkbox color="primary" {...props} />);
      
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
                          <h3>Current Employees</h3>
                      </Box>

                      <Box justifyContent="space-between" display="flex" flexDirection="column" p={2}>

                        <h5>Filters:</h5>


                        <Box justifyContent="space-around" display="flex" flexDirection={this.state.largeScreen?"row":"column"}>
                          <Box p={2} width={200}>
                            <span>Department:</span>
                            <DropdownList
                              filter
                              data={this.state.allDepartments.map(item => item.name)}
                              value={this.state.departmentFilter}
                              onChange={(val) => {
                                this.setInputValue("departmentFilter",val)
                              }}
                            />
                          </Box>                          

                          <Box p={2} width={200}>
                            <span>Supervisor:</span>
                            <DropdownList
                              filter
                              data={this.state.allSupervisors.map(sup => sup.name)}
                              value={this.state.supervisorFilter}
                              onChange={(val) => {
                                this.setInputValue("supervisorFilter",val)
                              }}
                            />
                          </Box>                          

                          <Box p={2} width={200}>
                            <SubmitButton
                              text="Clear Filters"
                              onClick={() => {
                                this.setInputValue("departmentFilter", "")
                                this.setInputValue("supervisorFilter", "")
                              }}
                            />
                          </Box>
                          
                        </Box>


                      </Box>

                      <Box p={2}>
                        <Table
                          deleteFunction={this.removeEmployee}
                          columns={this.state.employeesColumns}
                          data={this.state.allEmployees?this.state.allEmployees:[]}
                          getRowProps={(row) => ({
                              className: "clickable",
                              onClick: () => {
                                  this.selectEmployee(row.index)
                              },
                          })}
                        />
                      </Box>

                      <Box p={2}>
                        <SubmitButton
                            text="Add New Employee"
                            onClick={() => {
                              this.setInputValue("newEmployee",true)
                              this.setInputValue("editEmployeePopUpOpen",true)
                            }}
                        />
                      </Box>

                  </Box>
                </div>

                
                <PopUp
                  openStateVariable={this.state.showSecurityRecordEditMenu}
                  onCloseFunction={()=>{
                    this.closeSecurityRecord()
                  }}
                  title={this.state.newSecurityRecord?"Enter new security record details:":"Edit security record details:"}
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    <Box display="flex" flexDirection="column">
                    
                      <Box justifyContent="space-around" display="flex" flexDirection={this.state.largeScreen?"row":"column"} flexWrap="wrap">
                          
                        <Box p={2}>
                          <TextBox
                            required
                            label="Expiry Date"
                            type="datetime-local"
                            value={this.state.selectedEmployeeSecurityRecordExpiryDate?this.state.selectedEmployeeSecurityRecordExpiryDate:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedEmployeeSecurityRecordExpiryDate", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                          
                        <Box p={2}>
                          <TextBox
                            required
                            label="Reference"
                            type="text"
                            value={this.state.selectedEmployeeSecurityRecordSecurityReference?this.state.selectedEmployeeSecurityRecordSecurityReference:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedEmployeeSecurityRecordSecurityReference", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        
                        <Box p={2} width={200}>
                          <span>Security Level:</span>
                          <DropdownList
                            data={this.state.allEmployeeSecurityLevels.map(item => item.name)}
                            value={this.state.selectedEmployeeSecurityRecordSecurityLevel}
                            onChange={(val) => {
                              this.setInputValue("selectedEmployeeSecurityRecordSecurityLevel",val)
                            }}
                          />
                        </Box>
                        
                        <div className="mb-3">
                          <label htmlFor="formFile" className="form-label">
                            {this.state.selectedEmployeeSecurityRecordOID !==-1?
                            <>Select & upload a certificate (PDF only) to replace the existing certificate for this employee record:</>
                            :<>Select & upload a certificate (PDF only) to add for this employee record:</>}
                          </label>
                          <input
                            className="form-control"
                            type="file"
                            id="formFile"
                            accept="application/pdf"
                            onChange={(event) =>
                              this._isMounted && this.setState(
                                {
                                  securityPDFToUpload: event.target.files[0],
                                }
                              )
                            }
                          />
                        </div>
                      </Box>
                      
                      <Box justifyContent="space-around" display="flex" flexDirection={this.state.largeScreen?"row":"column"} flexWrap="wrap">
                        <Box p={2}>
                          <SubmitButton
                            text = {this.state.newSecurityRecord?"Save New Record":"Update & Close"}
                            onClick={() => {
                              this.saveEmployeeSecurityRecord()
                              if (this.state.securityPDFToUpload){
                                if (this.state.selectedEmployeeTrainingRecordOID !==-1) {
                                  this.removeSecurityPDF()
                                }
                                this.uploadSecurityPDF()
                              }
                              this.closeSecurityRecord()
                              this.getEmployees(0, 30, [this.state.departmentFilter, this.state.supervisorFilter, this.state.locationFilter])
                            }}
                          />
                        </Box>

                        <Box p={2}>
                          <SubmitButton
                            text = "Close"
                            onClick={() => {
                              this.closeSecurityRecord()
                            }}
                          />
                        </Box>
                      </Box>
                    </Box>
                  }
                />

                
                <PopUp
                  openStateVariable={this.state.showTrainingRecordEditMenu}
                  onCloseFunction={()=>{
                    this.closeTrainingRecord()
                  }}
                  title={this.state.newTrainingRecord?"Enter new training record details:":"Edit selected training record details:"}
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    
                    <Box display="flex" flexDirection="column">
                      
                      <Box justifyContent="space-around" display="flex" flexDirection={this.state.largeScreen?"row":"column"} flexWrap="wrap">
                        
                        <Box p={2}>
                          <TextBox
                            required
                            label="Last Completed"
                            type="datetime-local"
                            value={this.state.selectedEmployeeTrainingRecordLastCompleted?this.state.selectedEmployeeTrainingRecordLastCompleted.replace(" ","T").substring():""}
                            onChange={event => {
                              const { value } = event.target;
                              console.log(value)
                              this.setInputValue("selectedEmployeeTrainingRecordLastCompleted", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                          
                        <Box p={2}>
                          <TextBox
                            label="Grade"
                            type="text"
                            value={this.state.selectedEmployeeTrainingRecordGrade?this.state.selectedEmployeeTrainingRecordGrade:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedEmployeeTrainingRecordGrade", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>

                        <Box p={2} width={200}>
                          <span>Training Type*:</span>
                          <DropdownList
                            filter
                            data={this.state.allEmployees[this.state.selectedEmployeeIndex]?(this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords?this.state.trainingList.filter(item => !this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords.map(rec => rec.record.name).includes(item.name) )
                              .map(item => item.name):[]):[]}
                            value={this.state.selectedEmployeeTrainingRecordName}
                            onChange={(val) => {
                              this.setInputValue("selectedEmployeeTrainingRecordName",val)
                            }}
                          />
                        </Box>
                        
                        <div className="mb-3">
                          <label htmlFor="formFile" className="form-label">
                            {this.state.selectedEmployeeTrainingRecordOID !==-1?
                            <>Select & upload a certificate (PDF only) to replace the existing certificate for this employee record:</>
                            :<>Select & upload a certificate (PDF only) to add for this employee record:</>}
                          </label>
                          <input
                            className="form-control"
                            type="file"
                            id="formFile"
                            accept="application/pdf"
                            onChange={(event) =>
                              this._isMounted && this.setState(
                                {
                                  trainingPDFToUpload: event.target.files[0],
                                }
                              )
                            }
                          />
                        </div>

                      </Box>
                      
                      <Box justifyContent="space-around" display="flex" flexDirection={this.state.largeScreen?"row":"column"} flexWrap="wrap">
                        <Box p={2}>
                          <SubmitButton
                            text = {this.state.newTrainingRecord?"Save New Record":"Update & Close"}
                            onClick={() => {
                              this.saveEmployeeTrainingRecord()
                              if (this.state.trainingPDFToUpload){
                                if (this.state.selectedEmployeeTrainingRecordOID !==-1) {
                                  this.removeTrainingPDF()
                                }
                                this.uploadTrainingPDF()
                              }
                              this.closeTrainingRecord()
                              this.getEmployees(0, 30, [this.state.departmentFilter, this.state.supervisorFilter, this.state.locationFilter])
                            }}
                          />
                        </Box>

                        <Box p={2}>
                          <SubmitButton
                            text = "Close"
                            onClick={() => {
                              this.closeTrainingRecord()
                            }}
                          />
                        </Box>
                      </Box>

                    </Box>
                  }
                />

                <PopUp
                  openStateVariable={this.state.confirmEmployeeRemovalPopUp}
                  onCloseFunction={()=>{this.setInputValue("confirmEmployeeRemovalPopUp",false)}}
                  title="Are you sure you want to remove this employee?"
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    <>
                      <Box p={2}>
                        <Tooltip disableFocusListener title="YES">
                          <CheckCircleIcon fontSize="large" onClick={() =>{
                            this.setInputValue('confirmEmployeeRemovalPopUp', false);
                            this.removeThisEmployee();
                          }}/>
                        </Tooltip>
                      </Box>
                      <Box p={2}>
                        <Tooltip disableFocusListener title="NO">
                          <CancelIcon fontSize="large" onClick={() => {
                            this.setInputValue('confirmEmployeeRemovalPopUp', false)
                          }}/>
                        </Tooltip>
                      </Box>
                    </>
                  }
                />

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
                  onCloseFunction={()=>{this.closeEmergencyContact()}}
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
                          this.closeEmergencyContact()
                        }}
                      />
                    </Box>
                  }
                />

                <PopUp
                  openStateVariable={this.state.editEmployeePopUpOpen}
                  onCloseFunction={()=>{
                    this.closeSelectedEmployee()
                  }}
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    <Box justifyContent="space-between" display="flex" flexDirection="column">
                      <Box p={2}>
                        {this.state.newEmployee?<h3>New Employee Details:</h3>:<h3>Selected Employee Details:</h3>}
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

                              <Box p={2} width={200}>
                                <span>Status*:</span>
                                <DropdownList
                                  filter
                                  containerClassName="dropdown-list"
                                  data={this.state.allEmployeeStatuses.map(item => item.name)}
                                  value={this.state.selectedEmployeeStatusName}
                                  onChange={(val) => {
                                    this.setInputValue("selectedEmployeeStatusName",val)
                                  }}
                                />
                              </Box>

                              <Box p={2} width={200}>
                                <TextBox
                                  type="datetime-local"
                                  label="Start Date"
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeStartDate", value);
                                  }}
                                  value={this.state.selectedEmployeeStartDate.replace(" ","T")}
                                  onKeyDown={() => {}}
                                  disabled={this.state.newEmployee?false:true}
                                />
                              </Box>

                              <Box p={2} width={200}>
                                <span>Department*:</span>
                                <DropdownList
                                  filter
                                  containerClassName="dropdown-list"
                                  data={this.state.allDepartments.map(item => item.name)}
                                  value={this.state.selectedEmployeeDepartment}
                                  onChange={(val) => {
                                    this.setInputValue("selectedEmployeeDepartment",val)
                                  }}
                                />
                              </Box>

                              <Box p={2} width={200}>
                                <span>Supervisor*:</span>
                                <DropdownList
                                  filter
                                  containerClassName="dropdown-list"
                                  data={this.state.allSupervisors.map(sup => sup.name)}
                                  value={this.state.selectedEmployeeSupervisor}
                                  onChange={(val) => {
                                    this.setInputValue("selectedEmployeeSupervisor",val)
                                  }}
                                />
                              </Box>

                              <Box p={2} width={200}>
                                <span>Position*:</span>
                                <DropdownList
                                  filter
                                  containerClassName="dropdown-list"
                                  data={this.state.allPositions.map(item => item.name)}
                                  value={this.state.selectedEmployeePositionName}
                                  onChange={(val) => {
                                    this.setInputValue("selectedEmployeePositionName",val)
                                  }}
                                />
                              </Box>

                              <Box p={2} width={200}>
                                <span>Location*:</span>
                                <DropdownList
                                  filter
                                  containerClassName="dropdown-list"
                                  data={this.state.allLocations}
                                  value={this.state.selectedEmployeeLocation}
                                  onChange={(val) => {
                                    this.setInputValue("selectedEmployeeLocation",val)
                                  }}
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
                                  required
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
                                data={this.state.selectedEmployeeEmergencyContacts?this.state.selectedEmployeeEmergencyContacts:[]}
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
                      
                      <Collapsible
                        closedContainerClass="box stretch"
                        closed={
                          <div className="grid2by2">
                            <h2>Assigned Resources</h2>

                            <div className="centered">
                              {" "}
                              <i className="fas fa-plus"></i>{" "}
                            </div>
                          </div>
                        }
                        containerClass="transparent box stretch"
                        open={
                          <div>
                            <strong>Assigned Resources:</strong><br/><br/>  

                            <Box justifyContent="space-around" display="flex" flexDirection="row" flexWrap="wrap">
                              <Box p={2}>
                                <TextBox
                                  required
                                  label="Cell Phone Serial Number"
                                  type="text"
                                  value={this.state.selectedEmployeeAssignedResourcesCellSerialNum?this.state.selectedEmployeeAssignedResourcesCellSerialNum:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAssignedResourcesCellSerialNum", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>

                              <Box p={2}>
                                <TextBox
                                  required
                                  label="VOIP Phone Serial Number"
                                  type="text"
                                  value={this.state.selectedEmployeeAssignedResourcesVoipSerialNum?this.state.selectedEmployeeAssignedResourcesVoipSerialNum:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAssignedResourcesVoipSerialNum", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                              
                              <Box p={2}>
                                <TextBox
                                  required
                                  label="Computer Serial Number"
                                  type="text"
                                  value={this.state.selectedEmployeeAssignedResourcesCompSerialNum?this.state.selectedEmployeeAssignedResourcesCompSerialNum:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAssignedResourcesCompSerialNum", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                              
                              <Box p={2}>
                                <TextBox
                                  label="Monitor Number"
                                  type="text"
                                  value={this.state.selectedEmployeeAssignedResourcesMonitorNum?this.state.selectedEmployeeAssignedResourcesMonitorNum:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAssignedResourcesMonitorNum", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                              
                              <Box p={2}>
                                <TextBox
                                  label="Locker Number"
                                  type="text"
                                  value={this.state.selectedEmployeeAssignedResourcesLockerNum?this.state.selectedEmployeeAssignedResourcesLockerNum:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAssignedResourcesLockerNum", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                              
                              <Box p={2}>
                                <TextBox
                                  label="Assigned Locker Combination"
                                  type="text"
                                  value={this.state.selectedEmployeeAssignedResourcesLockerComb?this.state.selectedEmployeeAssignedResourcesLockerComb:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAssignedResourcesLockerComb", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                              
                              <Box p={2}>
                                <TextBox
                                  label="Badge Number"
                                  type="text"
                                  value={this.state.selectedEmployeeAssignedResourcesBadgeNum?this.state.selectedEmployeeAssignedResourcesBadgeNum:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAssignedResourcesBadgeNum", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                              
                              <Box p={2}>
                                <TextBox
                                  label="Bench Location"
                                  type="text"
                                  value={this.state.selectedEmployeeAssignedResourcesBenchLoc?this.state.selectedEmployeeAssignedResourcesBenchLoc:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAssignedResourcesBenchLoc", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                              
                              <Box p={2}>
                                <TextBox
                                  label="Cubicle Location"
                                  type="text"
                                  value={this.state.selectedEmployeeAssignedResourcesCubicleLoc?this.state.selectedEmployeeAssignedResourcesCubicleLoc:""}
                                  onChange={event => {
                                    const { value } = event.target;
                                    this.setInputValue("selectedEmployeeAssignedResourcesCubicleLoc", value);
                                  }}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                              
                              <Box p={2}>
                                <span>Cell Phone Model*:</span>
                                <DropdownList
                                  value={this.state.selectedEmployeeAssignedResourcesCellModel}
                                  containerClassName="dropdown-list"
                                  data={this.state.allCellPhoneModels.map(model => model.name)}
                                  onChange={(val) => this.setInputValue("selectedEmployeeAssignedResourcesCellModel", val)}
                                />
                              </Box>
                              
                              <Box p={2}>
                                <span>Computer Model*:</span>
                                <DropdownList
                                  value={this.state.selectedEmployeeAssignedResourcesCompModel}
                                  containerClassName="dropdown-list"
                                  data={this.state.allComputerModels.map(model => model.name)}
                                  onChange={(val) => this.setInputValue("selectedEmployeeAssignedResourcesCompModel", val)}
                                />
                              </Box>
                              
                              <Box p={2}>
                                <span>Voip Phone Model*:</span>
                                <DropdownList
                                  value={this.state.selectedEmployeeAssignedResourcesVoipModel}
                                  containerClassName="dropdown-list"
                                  data={this.state.allVoipPhoneModels.map(model => model.name)}
                                  onChange={(val) => this.setInputValue("selectedEmployeeAssignedResourcesVoipModel", val)}
                                />
                              </Box>

                            </Box>
                          </div>
                        }
                      />

                      {(this.state.selectedEmployeeSecurityRecordsLoaded===true && this.state.selectedEmployeeTrainingRecordsLoaded===true)?
                      <>
                      <Collapsible
                        closedContainerClass="box stretch"
                        closed={
                          <div className="grid2by2">
                            <h2>Security Records</h2>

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
                              <strong>Security Records:</strong>
                              <SubmitButton
                                text="Add Security Record"
                                onClick={() => {
                                  this.setInputValue("newSecurityRecord",true)
                                  this.setInputValue('showSecurityRecordEditMenu', true)
                                }}
                              />
                            </Box><br/><br/>  

                            <Box justifyContent="space-around" display="flex" flexDirection="row" flexWrap="wrap">
                              <Table
                                columns={this.state.securityRecordsColumns}
                                data={this.state.allEmployees[this.state.selectedEmployeeIndex]?(this.state.allEmployees[this.state.selectedEmployeeIndex].securityRecords?this.state.allEmployees[this.state.selectedEmployeeIndex].securityRecords:[]):[]}
                                getRowProps={(row) => ({
                                  className: "clickable",
                                  onClick: () => {
                                    this.selectSecurityRecord(row.index);
                                  },
                                })}
                              />
                            </Box>
                          </div>
                        }
                      />
                      <Collapsible
                        closedContainerClass="box stretch"
                        closed={
                          <div className="grid2by2">
                            <h2>Training Records</h2>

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
                              <strong>Training Records:</strong>
                              <SubmitButton
                                text="Add Training Record"
                                onClick={() => {
                                  this.setInputValue("newTrainingRecord",true)
                                  this.setInputValue('showTrainingRecordEditMenu', true)
                                }}
                              />
                            </Box><br/><br/>  

                            <Box justifyContent="space-around" display="flex" flexDirection="row" flexWrap="wrap">
                              <Table
                                columns={this.state.trainingRecordsColumns}
                                data={this.state.allEmployees[this.state.selectedEmployeeIndex]?(this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords?this.state.allEmployees[this.state.selectedEmployeeIndex].trainingRecords:[]):[]}
                                getRowProps={(row) => ({
                                  className: "clickable",
                                  onClick: () => {
                                    this.selectTrainingRecord(row.index);
                                  },
                                })}
                              />
                            </Box>
                          </div>
                        }
                      />
                      </>
                      :<h2>Loading Security and Training Records...</h2>}


                      <Collapsible
                        closedContainerClass="box stretch"
                        closed={
                          <div className="grid2by2">
                            <h2>List of Resources Assigned</h2>

                            <div className="centered">
                              {" "}
                              <i className="fas fa-plus"></i>{" "}
                            </div>
                          </div>
                        }
                        containerClass="transparent box stretch"
                        open={
                          this.state.selectedEmployeePosition.trainingForPosition?
                          <div>
                            <strong>Hardware Resources Assigned:</strong><br/><br/>

                            <Box display="flex" flexDirection={this.state.largeScreen?"row":"column"} flexWrap="wrap">
                              {this.state.selectedEmployeePosition.trainingForPosition.locker===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedLocker}
                                    name="selectedEmployeeResourcesAssignedLocker"
                                  />
                                  }
                                  label={"Locker"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.voip_usb_headset===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedVoipUSBHeadset}
                                    name="selectedEmployeeResourcesAssignedVoipUSBHeadset"
                                  />
                                  }
                                  label={"VOIP USB Headset"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.voip_bluetooth_earpiece===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedVoipBluetoothEarpiece}
                                    name="selectedEmployeeResourcesAssignedVoipBluetoothEarpiece"
                                  />
                                  }
                                  label={"VOIP Bluetooth Earpiece"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.voip_phone===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedVoipPhone}
                                    name="selectedEmployeeResourcesAssignedVoipPhone"
                                  />
                                  }
                                  label={"VOIP Phone"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.cell_phone===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedCellPhone}
                                    name="selectedEmployeeResourcesAssignedCellPhone"
                                  />
                                  }
                                  label={"Cell Phone"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.additional_monitor===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedAdditionalMonitor}
                                    name="selectedEmployeeResourcesAssignedAdditionalMonitor"
                                  />
                                  }
                                  label={"Additional Monitor"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.bench_space===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedBenchSpace}
                                    name="selectedEmployeeResourcesAssignedBenchSpace"
                                  />
                                  }
                                  label={"Bench Space"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.chair===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedChair}
                                    name="selectedEmployeeResourcesAssignedChair"
                                  />
                                  }
                                  label={"Chair"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.cubicle===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedCubicle}
                                    name="selectedEmployeeResourcesAssignedCubicle"
                                  />
                                  }
                                  label={"Cubicle"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.de_soldering_tools===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedDESolderingTools}
                                    name="selectedEmployeeResourcesAssignedDESolderingTools"
                                  />
                                  }
                                  label={"DE Soldering Tools"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.hand_tools===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedHandTools}
                                    name="selectedEmployeeResourcesAssignedHandTools"
                                  />
                                  }
                                  label={"Hand Tools"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.hot_air_blower===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedHotAirBlower}
                                    name="selectedEmployeeResourcesAssignedHotAirBlower"
                                  />
                                  }
                                  label={"Hot Air Blower"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.mag_light===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedMagLight}
                                    name="selectedEmployeeResourcesAssignedMagLight"
                                  />
                                  }
                                  label={"Mag Light"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.microscope===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedMicroscope}
                                    name="electedEmployeeResourcesAssignedMicroscope"
                                  />
                                  }
                                  label={"Microscope"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.soldering_iron===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedSolderingIron}
                                    name="selectedEmployeeResourcesAssignedSolderingIron"
                                  />
                                  }
                                  label={"Soldering Iron"}
                                />
                              </Box>
                              :<></>}
                            </Box>
                            <br/><br/>

                            <strong>Software Resources Assigned:</strong><br/><br/>

                            <Box display="flex" flexDirection={this.state.largeScreen?"row":"column"} flexWrap="wrap">
                              
                              {this.state.selectedEmployeePosition.trainingForPosition.webex_teams===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedWebexTeams}
                                    name="selectedEmployeeResourcesAssignedWebexTeams"
                                  />
                                  }
                                  label={"Webex Teams"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.webex_meetings===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedWebexMeetings}
                                    name="selectedEmployeeResourcesAssignedWebexMeetings"
                                  />
                                  }
                                  label={"Webex Meetings"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.ap_access===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedApAccess}
                                    name="selectedEmployeeResourcesAssignedApAccess"
                                  />
                                  }
                                  label={"AP Access"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.netsuite_admin_level_access===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedNetsuiteAdminLevelAccess}
                                    name="selectedEmployeeResourcesAssignedNetsuiteAdminLevelAccess"
                                  />
                                  }
                                  label={"Netsuite Admin Level Access"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.netsuite_warehouse_level_access===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedNetsuiteWarehouseLevelAccess}
                                    name="selectedEmployeeResourcesAssignedNetsuiteWarehouseLevelAccess"
                                  />
                                  }
                                  label={"Netsuite Warehouse Level Access"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.microsoft_office===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedMicrosoftOffice}
                                    name="selectedEmployeeResourcesAssignedMicrosoftOffice"
                                  />
                                  }
                                  label={"Microsoft Office"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.git===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedGit}
                                    name="selectedEmployeeResourcesAssignedGit"
                                  />
                                  }
                                  label={"Git"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.microsoft_sql_server_management_studio===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedMicrosoftSqlServerManagementStudio}
                                    name="selectedEmployeeResourcesAssignedMicrosoftSqlServerManagementStudio"
                                  />
                                  }
                                  label={"Microsoft SQL Server Management Studio"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.putty===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedPutty}
                                    name="selectedEmployeeResourcesAssignedPutty"
                                  />
                                  }
                                  label={"Putty"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.visual_studio_c_sharp===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedVisualStudioCSharp}
                                    name="selectedEmployeeResourcesAssignedVisualStudioCSharp"
                                  />
                                  }
                                  label={"Visual Studio C#"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.visual_studio_code===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedVisualStudioCode}
                                    name="selectedEmployeeResourcesAssignedVisualStudioCode"
                                  />
                                  }
                                  label={"Visual Studio Code"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.wireshark===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedWireshark}
                                    name="selectedEmployeeResourcesAssignedWireshark"
                                  />
                                  }
                                  label={"Wireshark"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.adobe_creative_cloud===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedAdobeCreativeCloud}
                                    name="selectedEmployeeResourcesAssignedAdobeCreativeCloud"
                                  />
                                  }
                                  label={"Adobe Creative Cloud"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.adobe_sign===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedAdobeSign}
                                    name="selectedEmployeeResourcesAssignedAdobeSign"
                                  />
                                  }
                                  label={"Adobe Sign"}
                                />
                              </Box>
                              :<></>}

                              {this.state.selectedEmployeePosition.trainingForPosition.lucidchart===true?
                              <Box p={2}>
                                <FormControlLabel
                                  disabled={false}
                                  control={
                                  <RedCheckBox
                                    required
                                    onChange={this.handleInputChange}
                                    checked={this.state.selectedEmployeeResourcesAssignedLucidChart}
                                    name="selectedEmployeeResourcesAssignedLucidChart"
                                  />
                                  }
                                  label={"Lucid Chart"}
                                />
                              </Box>
                              :<></>}
                              
                            </Box>
                          </div>
                          :<></>
                        }
                      />



                      <Box justifyContent="space-around" display="flex" flexDirection="row" flexWrap="wrap">

                        <Box p={2}>
                          <SubmitButton
                            text = {this.state.newEmployee?"Save New Employee":"Save Selected Employee Details"}
                            onClick={() => {
                              if (this.state.newEmployee === true){
                                this.setInputValue("newEmployee",false)
                                this.addNewEmployee()
                              } else {
                                this.updateEmployeeDetails()
                              }
                              this.closeSelectedEmployee()
                            }}
                          />
                        </Box>

                        <Box p={2}>
                          <SubmitButton
                            text = "Close"
                            onClick={() => {
                              this.closeSelectedEmployee()
                              if (this.state.newEmployee === true){
                                this.setInputValue("newEmployee",false)
                              }
                            }}
                          />
                        </Box>

                      </Box>
                    </Box>
                  }
                />
              </div>
            </div>
        )
    }
}

export default Employees