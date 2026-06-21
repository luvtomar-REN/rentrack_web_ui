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
import { withStyles } from "@material-ui/core/styles";
import { red } from "@material-ui/core/colors";
import Collapsible from "../reusableComponents/Collapsible";

class HRPositions extends React.Component {
    constructor(props){
        super(props);
        this._isMounted = false;
        this.state= {
          loadedDetails: false,
          largeScreen: true,

          //router call state variables
          allPositions:[],
          allComputerModels:[],
          trainingList:[],
          allEmployees:[],

          //position table state variables
          positionTableColumns:[
              {
                  Header: "Positions",
                  accessor: "name",
              },
              {
                  Header: "Delete",
                  accessor: "delete",
              }
          ],

          // add / edit position menu
          newPosition: false,
          editPositionPopUpOpen: false,

          //list of new / selected position state variables
          selectedPositionIndex:-1,
          selectedPositionId:-1,
          selectedPositionName:"",
          selectedPositionIsHourly:"",
          selectedPositionBackupType:"",
          selectedPositionComputerModel:"",
          selectedPositionResourcesRequiredWebexTeams:false,
          selectedPositionResourcesRequiredWebexMeetings:false,
          selectedPositionResourcesRequiredApAccess:false,
          selectedPositionResourcesRequiredNetsuiteAdminLevelAccess:false,
          selectedPositionResourcesRequiredNetsuiteWarehouseLevelAccess:false,
          selectedPositionResourcesRequiredMicrosoftOffice:false,
          selectedPositionResourcesRequiredGit:false,
          selectedPositionResourcesRequiredMicrosoftSqlServerManagementStudio:false,
          selectedPositionResourcesRequiredPutty:false,
          selectedPositionResourcesRequiredVisualStudioCSharp:false,
          selectedPositionResourcesRequiredVisualStudioCode:false,
          selectedPositionResourcesRequiredWireshark:false,
          selectedPositionResourcesRequiredLocker:false,
          selectedPositionResourcesRequiredVoipUSBHeadset:false,
          selectedPositionResourcesRequiredVoipBluetoothEarpiece:false,
          selectedPositionResourcesRequiredVoipPhone:false,
          selectedPositionResourcesRequiredCellPhone:false,
          selectedPositionResourcesRequiredAdditionalMonitor:false,
          selectedPositionResourcesRequiredBenchSpace:false,
          selectedPositionResourcesRequiredChair:false,
          selectedPositionResourcesRequiredCubicle:false,
          selectedPositionResourcesRequiredDESolderingTools:false,
          selectedPositionResourcesRequiredHandTools:false,
          selectedPositionResourcesRequiredHotAirBlower:false,
          selectedPositionResourcesRequiredMagLight:false,
          selectedPositionResourcesRequiredMicroscope:false,
          selectedPositionResourcesRequiredSolderingIron:false,
          selectedPositionResourcesRequiredAdobeCreativeCloud:false,
          selectedPositionResourcesRequiredAdobeSign:false,
          selectedPositionResourcesRequiredLucidChart:false,
          
          selectedPositionResourcesRequiredOriginalWebexTeams:false,
          selectedPositionResourcesRequiredOriginalWebexMeetings:false,
          selectedPositionResourcesRequiredOriginalApAccess:false,
          selectedPositionResourcesRequiredOriginalNetsuiteAdminLevelAccess:false,
          selectedPositionResourcesRequiredOriginalNetsuiteWarehouseLevelAccess:false,
          selectedPositionResourcesRequiredOriginalMicrosoftOffice:false,
          selectedPositionResourcesRequiredOriginalGit:false,
          selectedPositionResourcesRequiredOriginalMicrosoftSqlServerManagementStudio:false,
          selectedPositionResourcesRequiredOriginalPutty:false,
          selectedPositionResourcesRequiredOriginalVisualStudioCSharp:false,
          selectedPositionResourcesRequiredOriginalVisualStudioCode:false,
          selectedPositionResourcesRequiredOriginalWireshark:false,
          selectedPositionResourcesRequiredOriginalLocker:false,
          selectedPositionResourcesRequiredOriginalVoipUSBHeadset:false,
          selectedPositionResourcesRequiredOriginalVoipBluetoothEarpiece:false,
          selectedPositionResourcesRequiredOriginalVoipPhone:false,
          selectedPositionResourcesRequiredOriginalCellPhone:false,
          selectedPositionResourcesRequiredOriginalAdditionalMonitor:false,
          selectedPositionResourcesRequiredOriginalBenchSpace:false,
          selectedPositionResourcesRequiredOriginalChair:false,
          selectedPositionResourcesRequiredOriginalCubicle:false,
          selectedPositionResourcesRequiredOriginalDESolderingTools:false,
          selectedPositionResourcesRequiredOriginalHandTools:false,
          selectedPositionResourcesRequiredOriginalHotAirBlower:false,
          selectedPositionResourcesRequiredOriginalMagLight:false,
          selectedPositionResourcesRequiredOriginalMicroscope:false,
          selectedPositionResourcesRequiredOriginalSolderingIron:false,
          selectedPositionResourcesRequiredOriginalAdobeCreativeCloud:false,
          selectedPositionResourcesRequiredOriginalAdobeSign:false,
          selectedPositionResourcesRequiredOriginalLucidChart:false,
          
          selectedPositionRequiredTraining:[],
          selectedPositionOriginalRequiredTraining:[],
        }
        this.handleInputChange = this.handleInputChange.bind(this);
        this.removePosition = this.removePosition.bind(this);
    }

    async componentDidMount() {
        this._isMounted = true;
        this.updateDimensions();
        window.addEventListener("resize", this.updateDimensions.bind(this));
        await this.getPositionsWithDetails();
        await this.getCompModels();
        await this.getAllTraining();
        await this.getEmployees(0, 30, ["", "", ""]);
        this._isMounted && this.setState({
            loadedDetails: true,
        });
    }

    async componentWillUnmount() {
      this._isMounted = false;
      window.removeEventListener("resize", this.updateDimensions.bind(this));
    }

    async getPositionsWithDetails(){
      try {
        let res = await fetch("/getPositionsWithDetails", {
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

    async getAllTraining(){
      try {
        let res = await fetch("/getAllTraining", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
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

    removePosition(index){
      if (this.state.allEmployees.map(employee => employee.position.id).includes(this.state.allPositions[index].id)){
        alertService.error("This position can't be deleted becasue there's at least one employee assigned to this position.")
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
          if (property === "departmentFilter" || property === "supervisorFilter"){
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
        }, () => {
          if (name.includes("selectedPositionRequiredTraining")){
            let index = parseInt(name.split(" - ")[1])
            let currentSelectedPositionRequiredTraining = this.state.selectedPositionRequiredTraining
            if (value === true){
              currentSelectedPositionRequiredTraining.push(this.state.trainingList[index])
            } else if (value === false) {
              currentSelectedPositionRequiredTraining = currentSelectedPositionRequiredTraining.filter(item => (item.name !== this.state.trainingList[index].name))
            }
            this.setInputValue("selectedPositionRequiredTraining", currentSelectedPositionRequiredTraining)
          }
        });
    }

    selectPosition(index){
        this.setInputValue("selectedPositionIndex",index)
        this.setInputValue("selectedPositionId",this.state.allPositions[index].id)
        this.setInputValue("selectedPositionName",this.state.allPositions[index].name)
        this.setInputValue("selectedPositionIsHourly",this.state.allPositions[index].isHourly)
        this.setInputValue("selectedPositionBackupType",this.state.allPositions[index].backupType.name)
        this.setInputValue("selectedPositionComputerModel",this.state.allPositions[index].compModel.name)
        this.setInputValue("selectedPositionResourcesRequiredWebexTeams",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.webex_teams:false)
        this.setInputValue("selectedPositionResourcesRequiredWebexMeetings",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.webex_meetings:false)
        this.setInputValue("selectedPositionResourcesRequiredApAccess",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.ap_access:false)
        this.setInputValue("selectedPositionResourcesRequiredNetsuiteAdminLevelAccess",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.netsuite_admin_level_access:false)
        this.setInputValue("selectedPositionResourcesRequiredNetsuiteWarehouseLevelAccess",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.netsuite_warehouse_level_access:false)
        this.setInputValue("selectedPositionResourcesRequiredMicrosoftOffice",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.microsoft_office:false)
        this.setInputValue("selectedPositionResourcesRequiredGit",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.git:false)
        this.setInputValue("selectedPositionResourcesRequiredMicrosoftSqlServerManagementStudio",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.microsoft_sql_server_management_studio:false)
        this.setInputValue("selectedPositionResourcesRequiredPutty",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.putty:false)
        this.setInputValue("selectedPositionResourcesRequiredVisualStudioCSharp",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.visual_studio_c_sharp:false)
        this.setInputValue("selectedPositionResourcesRequiredVisualStudioCode",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.visual_studio_code:false)
        this.setInputValue("selectedPositionResourcesRequiredWireshark",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.wireshark:false)
        this.setInputValue("selectedPositionResourcesRequiredLocker",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.locker:false)
        this.setInputValue("selectedPositionResourcesRequiredVoipUSBHeadset",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.voip_usb_headset:false)
        this.setInputValue("selectedPositionResourcesRequiredVoipBluetoothEarpiece",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.voip_bluetooth_earpiece:false)
        this.setInputValue("selectedPositionResourcesRequiredVoipPhone",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.voip_phone:false)
        this.setInputValue("selectedPositionResourcesRequiredCellPhone",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.cell_phone:false)
        this.setInputValue("selectedPositionResourcesRequiredAdditionalMonitor",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.additional_monitor:false)
        this.setInputValue("selectedPositionResourcesRequiredBenchSpace",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.bench_space:false)
        this.setInputValue("selectedPositionResourcesRequiredChair",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.chair:false)
        this.setInputValue("selectedPositionResourcesRequiredCubicle",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.cubicle:false)
        this.setInputValue("selectedPositionResourcesRequiredDESodleringTools",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.de_soldering_tools:false)
        this.setInputValue("selectedPositionResourcesRequiredHandTools",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.hand_tools:false)
        this.setInputValue("selectedPositionResourcesRequiredHotAirBlower",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.hot_air_blower:false)
        this.setInputValue("selectedPositionResourcesRequiredMagLight",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.mag_light:false)
        this.setInputValue("selectedPositionResourcesRequiredMicroscope",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.microscope:false)
        this.setInputValue("selectedPositionResourcesRequiredSolderingIron",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.soldering_iron:false)
        this.setInputValue("selectedPositionResourcesRequiredAdobeCreativeCloud",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.adobe_creative_cloud:false)
        this.setInputValue("selectedPositionResourcesRequiredAdobeSign",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.adobe_sign:false)
        this.setInputValue("selectedPositionResourcesRequiredLucidChart",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.lucidchart:false)
        
        this.setInputValue("selectedPositionResourcesRequiredOriginalWebexTeams",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.webex_teams:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalWebexMeetings",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.webex_meetings:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalApAccess",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.ap_access:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalNetsuiteAdminLevelAccess",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.netsuite_admin_level_access:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalNetsuiteWarehouseLevelAccess",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.netsuite_warehouse_level_access:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalMicrosoftOffice",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.microsoft_office:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalGit",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.git:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalMicrosoftSqlServerManagementStudio",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.microsoft_sql_server_management_studio:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalPutty",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.putty:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalVisualStudioCSharp",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.visual_studio_c_sharp:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalVisualStudioCode",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.visual_studio_code:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalWireshark",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.wireshark:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalLocker",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.locker:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalVoipUSBHeadset",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.voip_usb_headset:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalVoipBluetoothEarpiece",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.voip_bluetooth_earpiece:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalVoipPhone",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.voip_phone:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalCellPhone",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.cell_phone:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalAdditionalMonitor",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.additional_monitor:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalBenchSpace",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.bench_space:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalChair",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.chair:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalCubicle",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.cubicle:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalDESodleringTools",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.de_soldering_tools:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalHandTools",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.hand_tools:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalHotAirBlower",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.hot_air_blower:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalMagLight",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.mag_light:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalMicroscope",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.microscope:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalSolderingIron",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.soldering_iron:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalAdobeCreativeCloud",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.adobe_creative_cloud:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalAdobeSign",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.adobe_sign:false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalLucidChart",this.state.allPositions[index].resourcesRequired?this.state.allPositions[index].resourcesRequired.lucidchart:false)

        this.setInputValue("selectedPositionRequiredTraining",this.state.allPositions[index].requiredTraining?this.state.allPositions[index].requiredTraining.map((item) => {
          return {name: item.name, daysLeft: item.daysLeft, daysBeforeExpiry: item.daysBeforeExpiry}
        }):[])

        this.setInputValue("selectedPositionOriginalRequiredTraining",this.state.allPositions[index].requiredTraining?this.state.allPositions[index].requiredTraining.map((item) => {
          return {name: item.name, daysLeft: item.daysLeft, daysBeforeExpiry: item.daysBeforeExpiry}
        }):[])
        this.setInputValue("editPositionPopUpOpen",true)
    }

    closePosition(){
        this.setInputValue("selectedPositionIndex",-1)
        this.setInputValue("selectedPositionId",-1)
        this.setInputValue("selectedPositionName","")
        this.setInputValue("selectedPositionIsHourly",false)
        this.setInputValue("selectedPositionBackupType","")
        this.setInputValue("selectedPositionComputerModel","")
        this.setInputValue("selectedPositionResourcesRequiredWebexTeams",false)
        this.setInputValue("selectedPositionResourcesRequiredWebexMeetings",false)
        this.setInputValue("selectedPositionResourcesRequiredApAccess",false)
        this.setInputValue("selectedPositionResourcesRequiredNetsuiteAdminLevelAccess",false)
        this.setInputValue("selectedPositionResourcesRequiredNetsuiteWarehouseLevelAccess",false)
        this.setInputValue("selectedPositionResourcesRequiredMicrosoftOffice",false)
        this.setInputValue("selectedPositionResourcesRequiredGit",false)
        this.setInputValue("selectedPositionResourcesRequiredMicrosoftSqlServerManagementStudio",false)
        this.setInputValue("selectedPositionResourcesRequiredPutty",false)
        this.setInputValue("selectedPositionResourcesRequiredVisualStudioCSharp",false)
        this.setInputValue("selectedPositionResourcesRequiredVisualStudioCode",false)
        this.setInputValue("selectedPositionResourcesRequiredWireshark",false)
        this.setInputValue("selectedPositionResourcesRequiredLocker",false)
        this.setInputValue("selectedPositionResourcesRequiredVoipUSBHeadset",false)
        this.setInputValue("selectedPositionResourcesRequiredVoipBluetoothEarpiece",false)
        this.setInputValue("selectedPositionResourcesRequiredVoipPhone",false)
        this.setInputValue("selectedPositionResourcesRequiredCellPhone",false)
        this.setInputValue("selectedPositionResourcesRequiredAdditionalMonitor",false)
        this.setInputValue("selectedPositionResourcesRequiredBenchSpace",false)
        this.setInputValue("selectedPositionResourcesRequiredChair",false)
        this.setInputValue("selectedPositionResourcesRequiredCubicle",false)
        this.setInputValue("selectedPositionResourcesRequiredDESodleringTools",false)
        this.setInputValue("selectedPositionResourcesRequiredHandTools",false)
        this.setInputValue("selectedPositionResourcesRequiredHotAirBlower",false)
        this.setInputValue("selectedPositionResourcesRequiredMagLight",false)
        this.setInputValue("selectedPositionResourcesRequiredMicroscope",false)
        this.setInputValue("selectedPositionResourcesRequiredSolderingIron",false)
        this.setInputValue("selectedPositionResourcesRequiredAdobeCreativeCloud",false)
        this.setInputValue("selectedPositionResourcesRequiredAdobeSign",false)
        this.setInputValue("selectedPositionResourcesRequiredLucidChart",false)
        
        this.setInputValue("selectedPositionResourcesRequiredOriginalWebexTeams",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalWebexMeetings",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalApAccess",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalNetsuiteAdminLevelAccess",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalNetsuiteWarehouseLevelAccess",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalMicrosoftOffice",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalGit",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalMicrosoftSqlServerManagementStudio",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalPutty",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalVisualStudioCSharp",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalVisualStudioCode",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalWireshark",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalLocker",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalVoipUSBHeadset",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalVoipBluetoothEarpiece",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalVoipPhone",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalCellPhone",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalAdditionalMonitor",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalBenchSpace",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalChair",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalCubicle",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalDESodleringTools",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalHandTools",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalHotAirBlower",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalMagLight",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalMicroscope",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalSolderingIron",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalAdobeCreativeCloud",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalAdobeSign",false)
        this.setInputValue("selectedPositionResourcesRequiredOriginalLucidChart",false)

        this.setInputValue("selectedPositionRequiredTraining",[])

        this.setInputValue("selectedPositionOriginalRequiredTraining",[])

        this.setInputValue("editPositionPopUpOpen",false)
    }

    async savePositionResourcesRequired(){
      let valid = true
      if (valid === false) {
        alertService.error("There's at least one issue with the list of resources required to the selected position.")
      } else {
        try {
          let res = await fetch("/savePositionResourcesRequired", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              positionID: this.state.allPositions[this.state.selectedPositionIndex].id,
              positionName: this.state.allPositions[this.state.selectedPositionIndex].name.replace("'","''"),
              webexTeams: this.state.selectedPositionResourcesRequiredWebexTeams,
              webexMeetings: this.state.selectedPositionResourcesRequiredWebexMeetings,
              apAccess: this.state.selectedPositionResourcesRequiredApAccess,
              netsuiteAdminLevelAccess: this.state.selectedPositionResourcesRequiredNetsuiteAdminLevelAccess,
              netsuiteWarehouseLevelAccess: this.state.selectedPositionResourcesRequiredNetsuiteWarehouseLevelAccess,
              microsoftOffice: this.state.selectedPositionResourcesRequiredMicrosoftOffice,
              git: this.state.selectedPositionResourcesRequiredGit,
              microsoftSqlServerManagementStudio: this.state.selectedPositionResourcesRequiredMicrosoftSqlServerManagementStudio,
              putty: this.state.selectedPositionResourcesRequiredPutty,
              visualStudioCSharp: this.state.selectedPositionResourcesRequiredVisualStudioCSharp,
              visualStudioCode: this.state.selectedPositionResourcesRequiredVisualStudioCode,
              wireshark: this.state.selectedPositionResourcesRequiredWireshark,
              locker: this.state.selectedPositionResourcesRequiredLocker,
              voipUSBHeadset: this.state.selectedPositionResourcesRequiredVoipUSBHeadset,
              voipBluetoothEarpiece: this.state.selectedPositionResourcesRequiredVoipBluetoothEarpiece,
              voipPhone: this.state.selectedPositionResourcesRequiredVoipPhone,
              cellPhone: this.state.selectedPositionResourcesRequiredCellPhone,
              additionalMonitor: this.state.selectedPositionResourcesRequiredAdditionalMonitor,
              benchSpace: this.state.selectedPositionResourcesRequiredBenchSpace,
              chair: this.state.selectedPositionResourcesRequiredChair,
              cubicle: this.state.selectedPositionResourcesRequiredCubicle,
              deSolderingTools: this.state.selectedPositionResourcesRequiredDESolderingTools,
              handTools: this.state.selectedPositionResourcesRequiredHandTools,
              hotAirBlower: this.state.selectedPositionResourcesRequiredHotAirBlower,
              magLight: this.state.selectedPositionResourcesRequiredMagLight,
              microscope: this.state.selectedPositionResourcesRequiredMicroscope,
              solderingIron: this.state.selectedPositionResourcesRequiredSolderingIron,
              adobeCreativeCloud: this.state.selectedPositionResourcesRequiredAdobeCreativeCloud,
              adobeSign: this.state.selectedPositionResourcesRequiredAdobeSign,
              lucidChart: this.state.selectedPositionResourcesRequiredLucidChart,
              
              webexTeamsOriginal: this.state.selectedPositionResouresRequiredOriginalWebexTeams,
              webexMeetingsOriginal: this.state.selectedPositionResouresRequiredOriginalWebexMeetings,
              apAccessOriginal: this.state.selectedPositionResouresRequiredOriginalApAccess,
              netsuiteAdminLevelAccessOriginal: this.state.selectedPositionResouresRequiredOriginalNetsuiteAdminLevelAccess,
              netsuiteWarehouseLevelAccessOriginal: this.state.selectedPositionResouresRequiredOriginalNetsuiteWarehouseLevelAccess,
              microsoftOfficeOriginal: this.state.selectedPositionResouresRequiredOriginalMicrosoftOffice,
              gitOriginal: this.state.selectedPositionResouresRequiredOriginalGit,
              microsoftSqlServerManagementStudioOriginal: this.state.selectedPositionResouresRequiredOriginalMicrosoftSqlServerManagementStudio,
              puttyOriginal: this.state.selectedPositionResouresRequiredOriginalPutty,
              visualStudioCSharpOriginal: this.state.selectedPositionResouresRequiredOriginalVisualStudioCSharp,
              visualStudioCodeOriginal: this.state.selectedPositionResouresRequiredOriginalVisualStudioCode,
              wiresharkOriginal: this.state.selectedPositionResouresRequiredOriginalWireshark,
              lockerOriginal: this.state.selectedPositionResouresRequiredOriginalLocker,
              voipUSBHeadsetOriginal: this.state.selectedPositionResouresRequiredOriginalVoipUSBHeadset,
              voipBluetoothEarpieceOriginal: this.state.selectedPositionResouresRequiredOriginalVoipBluetoothEarpiece,
              voipPhoneOriginal: this.state.selectedPositionResouresRequiredOriginalVoipPhone,
              cellPhoneOriginal: this.state.selectedPositionResouresRequiredOriginalCellPhone,
              additionalMonitorOriginal: this.state.selectedPositionResouresRequiredOriginalAdditionalMonitor,
              benchSpaceOriginal: this.state.selectedPositionResouresRequiredOriginalBenchSpace,
              chairOriginal: this.state.selectedPositionResouresRequiredOriginalChair,
              cubicleOriginal: this.state.selectedPositionResouresRequiredOriginalCubicle,
              deSolderingToolsOriginal: this.state.selectedPositionResouresRequiredOriginalDESolderingTools,
              handToolsOriginal: this.state.selectedPositionResouresRequiredOriginalHandTools,
              hotAirBlowerOriginal: this.state.selectedPositionResouresRequiredOriginalHotAirBlower,
              magLightOriginal: this.state.selectedPositionResouresRequiredOriginalMagLight,
              microscopeOriginal: this.state.selectedPositionResouresRequiredOriginalMicroscope,
              solderingIronOriginal: this.state.selectedPositionResouresRequiredOriginalSolderingIron,
              adobeCreativeCloudOriginal: this.state.selectedPositionResouresRequiredOriginalAdobeCreativeCloud,
              adobeSignOriginal: this.state.selectedPositionResouresRequiredOriginalAdobeSign,
              lucidChartOriginal: this.state.selectedPositionResouresRequiredOriginalLucidChart,
            })
          });
    
          let result = await res.json();
  
          if (result.success === true) {
            alertService.success("Successfully updated the list of required resources for the selected position.")
          } else if (result && result.success === false) {
            console.log(result.msg);
          }
        } catch (e) {
          console.log(e);
        }
      }
    }

    async addNewTrainingToPosition(){

      let newTraining = []

      for (let i = 0; i < this.state.selectedPositionRequiredTraining.length; i++){
          let training = this.state.selectedPositionRequiredTraining[i]
          if (!this.state.selectedPositionOriginalRequiredTraining.map(item => item.name).includes(training.name)){
              newTraining.push(training)
          }
      }
      if (newTraining.length === 0){
        return;
      }
      try {
        let res = await fetch("/addNewTrainingToPosition", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            positionID: this.state.allPositions[this.state.selectedPositionIndex].id,
            newTraining: newTraining,
          })
        });
  
        let result = await res.json();

        if (result.success === true) {
          alertService.success("Successfully added newly selected training for the selected position.")
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async removeTrainingForPosition(){

      let removeTraining = []

      for (let i = 0; i < this.state.selectedPositionOriginalRequiredTraining.length; i++){
          let training = this.state.selectedPositionOriginalRequiredTraining[i]
          if (!this.state.selectedPositionRequiredTraining.map(item => item.name).includes(training.name)){
              removeTraining.push(training)
          }
      }
      if (removeTraining.length === 0){
        return;
      }
      try {
        let res = await fetch("/removeTrainingForPosition", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            positionID: this.state.allPositions[this.state.selectedPositionIndex].id,
            removeTraining: removeTraining,
          })
        });
  
        let result = await res.json();

        if (result.success === true) {
          alertService.success("Successfully removed newly unselected training for the selected position.")
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async savePositionBasicDetails(){
      try {
        let res = await fetch("/savePositionBasicDetails", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            positionID: this.state.allPositions[this.state.selectedPositionIndex].id,
            computerModelName: this.state.selectedPositionComputerModel,
          })
        });
  
        let result = await res.json();

        if (result.success === true) {
          alertService.success("Successfully updated the computer model for the selected position.")
        } else if (result && result.success === false) {
          console.log(result.msg);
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
                        <Table
                          deleteFunction={this.removePosition}
                          columns={this.state.positionTableColumns}
                          data={this.state.allPositions?this.state.allPositions:[]}
                          getRowProps={(row) => ({
                              className: "clickable",
                              onClick: () => {
                                  this.selectPosition(row.index)
                              },
                          })}
                        />
                      </Box>

                      <Box p={2}>
                        <SubmitButton
                            text="Add New Position"
                            onClick={() => {
                              this.setInputValue("newPosition",true)
                              this.setInputValue("editPositionPopUpOpen",true)
                            }}
                        />
                      </Box>

                    </Box>

                    <PopUp
                      openStateVariable={this.state.editPositionPopUpOpen}
                      onCloseFunction={()=>{
                          this.closePosition()
                      }}
                      largeScreen={this.state.largeScreen}
                      title={this.state.newPosition?"Enter new position details:":"Selected position details:"}
                      dialogContent={
                          
                          <Box justifyContent="space-between" display="flex" flexDirection="column" flexWrap="wrap">


                              <Collapsible
                              closedContainerClass="box stretch"
                              closed={
                                  <div className="grid2by2">
                                  <h5>List of Resources Required</h5>
      
                                  <div className="centered">
                                      {" "}
                                      <i className="fas fa-plus"></i>{" "}
                                  </div>
                                  </div>
                              }
                              containerClass="transparent box stretch"
                              open={
                                    <div>
                                      <strong>Hardware Resources Assigned:</strong><br/><br/>
        
                                      <Box display="flex" flexDirection={this.state.largeScreen?"row":"column"} flexWrap="wrap">
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredLocker}
                                              name="selectedPositionResourcesRequiredLocker"
                                            />
                                            }
                                            label={"Locker"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredVoipUSBHeadset}
                                              name="selectedPositionResourcesRequiredVoipUSBHeadset"
                                            />
                                            }
                                            label={"VOIP USB Headset"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredVoipBluetoothEarpiece}
                                              name="selectedPositionResourcesRequiredVoipBluetoothEarpiece"
                                            />
                                            }
                                            label={"VOIP Bluetooth Earpiece"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredVoipPhone}
                                              name="selectedPositionResourcesRequiredVoipPhone"
                                            />
                                            }
                                            label={"VOIP Phone"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredCellPhone}
                                              name="selectedPositionResourcesRequiredCellPhone"
                                            />
                                            }
                                            label={"Cell Phone"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredAdditionalMonitor}
                                              name="selectedPositionResourcesRequiredAdditionalMonitor"
                                            />
                                            }
                                            label={"Additional Monitor"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredBenchSpace}
                                              name="selectedPositionResourcesRequiredBenchSpace"
                                            />
                                            }
                                            label={"Bench Space"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredChair}
                                              name="selectedPositionResourcesRequiredChair"
                                            />
                                            }
                                            label={"Chair"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredCubicle}
                                              name="selectedPositionResourcesRequiredCubicle"
                                            />
                                            }
                                            label={"Cubicle"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredDESolderingTools}
                                              name="selectedPositionResourcesRequiredDESolderingTools"
                                            />
                                            }
                                            label={"DE Soldering Tools"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredHandTools}
                                              name="selectedPositionResourcesRequiredHandTools"
                                            />
                                            }
                                            label={"Hand Tools"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredHotAirBlower}
                                              name="selectedPositionResourcesRequiredHotAirBlower"
                                            />
                                            }
                                            label={"Hot Air Blower"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredMagLight}
                                              name="selectedPositionResourcesRequiredMagLight"
                                            />
                                            }
                                            label={"Mag Light"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredMicroscope}
                                              name="selectedPositionResourcesRequiredMicroscope"
                                            />
                                            }
                                            label={"Microscope"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredSolderingIron}
                                              name="selectedPositionResourcesRequiredSolderingIron"
                                            />
                                            }
                                            label={"Soldering Iron"}
                                          />
                                        </Box>
                                      </Box>
                                      <br/><br/>
          
                                      <strong>Software Resources Assigned:</strong><br/><br/>
          
                                      <Box display="flex" flexDirection={this.state.largeScreen?"row":"column"} flexWrap="wrap">
                                        
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredWebexTeams}
                                              name="selectedPositionResourcesRequiredWebexTeams"
                                            />
                                            }
                                            label={"Webex Teams"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredWebexMeetings}
                                              name="selectedPositionResourcesRequiredWebexMeetings"
                                            />
                                            }
                                            label={"Webex Meetings"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredApAccess}
                                              name="selectedPositionResourcesRequiredApAccess"
                                            />
                                            }
                                            label={"AP Access"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredNetsuiteAdminLevelAccess}
                                              name="selectedPositionResourcesRequiredNetsuiteAdminLevelAccess"
                                            />
                                            }
                                            label={"Netsuite Admin Level Access"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredNetsuiteWarehouseLevelAccess}
                                              name="selectedPositionResourcesRequiredNetsuiteWarehouseLevelAccess"
                                            />
                                            }
                                            label={"Netsuite Warehouse Level Access"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredMicrosoftOffice}
                                              name="selectedPositionResourcesRequiredMicrosoftOffice"
                                            />
                                            }
                                            label={"Microsoft Office"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredGit}
                                              name="selectedPositionResourcesRequiredGit"
                                            />
                                            }
                                            label={"Git"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredMicrosoftSqlServerManagementStudio}
                                              name="selectedPositionResourcesRequiredMicrosoftSqlServerManagementStudio"
                                            />
                                            }
                                            label={"Microsoft SQL Server Management Studio"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredPutty}
                                              name="selectedPositionResourcesRequiredPutty"
                                            />
                                            }
                                            label={"Putty"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredVisualStudioCSharp}
                                              name="selectedPositionResourcesRequiredVisualStudioCSharp"
                                            />
                                            }
                                            label={"Visual Studio C#"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredVisualStudioCode}
                                              name="selectedPositionResourcesRequiredVisualStudioCode"
                                            />
                                            }
                                            label={"Visual Studio Code"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredWireshark}
                                              name="selectedPositionResourcesRequiredWireshark"
                                            />
                                            }
                                            label={"Wireshark"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredAdobeCreativeCloud}
                                              name="selectedPositionResourcesRequiredAdobeCreativeCloud"
                                            />
                                            }
                                            label={"Adobe Creative Cloud"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredAdobeSign}
                                              name="selectedPositionResourcesRequiredAdobeSign"
                                            />
                                            }
                                            label={"Adobe Sign"}
                                          />
                                        </Box>
          
                                        <Box p={2}>
                                          <FormControlLabel
                                            disabled={false}
                                            control={
                                            <RedCheckBox
                                              required
                                              onChange={this.handleInputChange}
                                              checked={this.state.selectedPositionResourcesRequiredLucidChart}
                                              name="selectedPositionResourcesRequiredLucidChart"
                                            />
                                            }
                                            label={"Lucid Chart"}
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
                                    <h5>List of Available and Required Training</h5>
        
                                    <div className="centered">
                                      {" "}
                                      <i className="fas fa-plus"></i>{" "}
                                    </div>
                                  </div>
                                }
                                containerClass="transparent box stretch"
                                open={
                                  <div>
                                    <strong>List of Available and Required Training:</strong><br/><br/>  
          
                                      <Box display="flex" flexDirection={this.state.largeScreen?"row":"column"} flexWrap="wrap">

                                        {this.state.trainingList.map((trainingItem, index) => (  
                                          <Box key={index} p={2}>
                                            <FormControlLabel
                                              key={index}
                                              disabled={false}
                                              control={
                                                <RedCheckBox
                                                  onChange={this.handleInputChange}
                                                  checked={(trainingItem.position.name === "All Staff")
                                                    ||(this.state.selectedPositionRequiredTraining.map(item => item.name).includes(trainingItem.name))}
                                                  name={"selectedPositionRequiredTraining - " + index.toString()}
                                                />
                                              }
                                              label={trainingItem.name}
                                            />
                                          </Box>
                                        ))}

                                      </Box>

                                  </div>
                                }
                              />

                              <Box p={2} width={200}>
                                <span>Computer Model:</span>
                                <DropdownList
                                  filter
                                  data={this.state.allComputerModels.map(item => item.name)}
                                  value={this.state.selectedPositionComputerModel}
                                  onChange={(val) => {
                                    this.setInputValue("selectedPositionComputerModel",val)
                                  }}
                                />
                              </Box>

                              <Box p={2}>
                                  <SubmitButton
                                    text = {this.state.newPosition?"Submit New Position Approval Request":"Save Position Updates"}
                                    onClick={() => {
                                      this.savePositionBasicDetails()
                                      this.savePositionResourcesRequired()
                                      this.addNewTrainingToPosition()
                                      this.removeTrainingForPosition()
                                      this.setInputValue('editPositionPopUpOpen', false)
                                      this.setInputValue('newPosition', false)
                                    }}
                                  />
                              </Box>

                              <Box p={2}>
                                  <SubmitButton
                                      text = "Close"
                                      onClick={() => {
                                        this.setInputValue('editPositionPopUpOpen', false)
                                        this.setInputValue('newPosition', false)
                                      }}
                                  />
                              </Box>

                          </Box>
                      }
                    />
                </div>
              </div>
            </div>
        )
    }
}

export default HRPositions