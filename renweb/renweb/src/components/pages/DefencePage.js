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
import {
  createAndDownloadWorkbook,
  readFileReturnHTML,
  readFileReturnJSON,
} from "../common/excel";

class Defence extends React.Component {
    constructor(props){
        super(props);
        this._isMounted = false;
        this.state= {
          loadedDetails: false,
          largeScreen: true,

          //router call state variables
          allCustomers: [],
          contractsList: [],
          cablePurchaseOrders:[],
          repairPurchaseOrders:[],
          shippingAddresses:[],
          allWorkOrderStages:[],
          allJobTypes:[],

          //selected customer state variables
          selectedCustomerName: "",
          showCustomerContractList: false,
          contractColumns: [
            {
              Header: "Name",
              accessor: "name",
            },
          ],

          //selected contract state variables
          selectedContractIndex: -1,
          showContract: false,
          selectedContractId:-1, 

          //selected contract customer orders state variables
          selectedContractRepairsTableColumns:[
            {
              Header: "Purchase Order",
              accessor: "name",
            },
          ],
          activeOrdersColumns:[
            {
              Header:"Purchase Order",
              accessor:"pO",
            }
          ],

          //selected customer order state variables
          selectedOrderIndex: -1,
          selectedOrderShippingAddress: "",
          selectedOrderShippingDate: "",
          selectedOrderPO:"",
          selectedOrderID:-1,
          openEditActiveOrder: false,
          workOrders: [],
          workOrdersColumns:[
            {
              Header:"Serial Number",
              accessor:"serialNumber",
            }
          ],
          workOrdersLoadingProgressValue: 0,
          workOrdersLoadingCurrentIndex:0,
          disableContinueworkOrdersScan: false,
          newOrder: false,
          newOrderType: "",

          //selected work order state variables
          selectedWorkOrderID: -1,
          selectedWorkOrderSerialNumber: "",
          selectedWorkOrderCreationDate: "",
          selectedWorkOrderName: "",
          selectedWorkOrderExpectedCompletionDate: "",
          selectedWorkOrderPriority: 500,
          selectedWorkOrderCurrentStage: "",
          selectedWorkOrderJobType: "",
          selectedWorkOrderLastTouchedBy: "",
          openEditActiveWorkOrder: false,
          newWorkOrder: false,
        }
        this.handleInputChange = this.handleInputChange.bind(this);
    }

    async componentDidMount() {
        this._isMounted = true;
        this.updateDimensions();
        window.addEventListener("resize", this.updateDimensions.bind(this));
        await this.getDefenseCustomers();
        await this.getShippingAddresses();
        await this.getAllWorkOrderStages();
        await this.getAllJobTypes();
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

    async getDefenseCustomers() {
      try {
        let res = await fetch("/getDefenseCustomers", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          this._isMounted && this.setState({ allCustomers: result.defenseCustomers });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getAllWorkOrderStages() {
      try {
        let res = await fetch("/getAllWorkOrderStages", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
        if (result.success === true) {
          this._isMounted && this.setState({ allWorkOrderStages: result.workOrderStages });
        } else if (result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getAllJobTypes() {
      try {
        let res = await fetch("/getAllJobTypes", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
        if (result.success === true) {
          this._isMounted && this.setState({ allJobTypes: result.jobTypes });
        } else if (result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getContracts(pageIndex,pageSize,filters) {
      try {
        let res = await fetch("/getContracts", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
              customerFilter: filters[0].replace("'","''"),
          }),
        });
  
        let result = await res.json();
        if (result && result.success) {
          this._isMounted && this.setState({
            contractsList: result.contracts || [],
            contractsPageCount: Math.ceil(result.total / pageSize),
          });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getCablePurchaseOrdersForContract(contractID){
      try {
        let res = await fetch("/getCablePurchaseOrdersForContract", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contractID: contractID,
          })
        });
  
        let result = await res.json();
        if (result.cablePurchaseOrders && result.success) {
          this._isMounted && this.setState({ cablePurchaseOrders: result.cablePurchaseOrders },
            () => {
              this.setInputValue("showContract", true)
            });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getRepairPurchaseOrdersForContract(contractID){
      try {
        let res = await fetch("/getRepairPurchaseOrdersForContract", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contractID: contractID,
          })
        });
  
        let result = await res.json();
        if (result.repairPurchaseOrders && result.success) {
          this._isMounted && this.setState({ repairPurchaseOrders: result.repairPurchaseOrders });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getRepairPurchaseWorkOrders(){
      this._isMounted && this.setState({ workOrders: []})
      try {
        let res = await fetch("/getRepairPurchaseWorkOrders", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerOrderID: this.state.selectedOrderID,
          })
        });
  
        let result = await res.json();
        if (result.workOrders && result.success) {
          this._isMounted && this.setState({ workOrders: result.workOrders });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getCablePurchaseWorkOrders(){
      this._isMounted && this.setState({ workOrders: []})
      try {
        let res = await fetch("/getCablePurchaseWorkOrders", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerOrderID: this.state.selectedOrderID,
          })
        });
  
        let result = await res.json();
        if (result.workOrders && result.success) {
          this._isMounted && this.setState({ workOrders: result.workOrders });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
    
    async getShippingAddresses(){
      try {
        let res = await fetch("/getShippingAddresses", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
        if (result.addresses && result.success) {
          let fixedAddresses = []
          for (var i = 0; i < result.addresses.length; i++){
            let fixedAddress = this.replaceCommas(result.addresses[i].name)
            fixedAddresses.push({id: result.addresses[i].id, name: fixedAddress.replace(", , ",", ")})
          }
          this._isMounted && this.setState({ shippingAddresses: fixedAddresses });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async HandleUploadWorkOrdersSheet() {
      if (this.state.workOrdersSheetToUpload) {
        let workOrdersFromSheet = await readFileReturnJSON(
          this.state.workOrdersSheetToUpload,
          "Work Orders"
        );
        if (workOrdersFromSheet.length == 0) {
          alertService.error("The uploaded spreadsheet is either empty or not in the required format. Please download a sample spreadsheet to ensure your uploaded sheet is in the correct format.")
          this.setInputValue("workOrdersUploadingInProgress",false)
        } else {
          this.setInputValue("workOrdersOkay", true)
          console.log(workOrdersFromSheet)
          this._isMounted && this.setState({
            workOrdersUnitsList: workOrdersFromSheet,
          });
        }
      } else {
        alertService.error("Please upload a valid work orders sheet first.")
      }
    }

    async downloadSampleSheet() {
      var sheetData = [
        [
          "Serial Number",
          "Work Order Name",
          "Expected Completion Date",
          "Priority",
        ],
      ];
      var sampleList = [
        {
          serialNumber: "542-0423",
          workOrderName: "Test Work Order 1",
          expectedCompletionDate: "2021/12/01",
          priority: "200",
        },
        {
          serialNumber: "NTCF07NQ",
          workOrderName: "Test Work Order 1",
          expectedCompletionDate: "2021/12/01",
          priority: "200",
        },
        {
          serialNumber: "R-UN375D",
          workOrderName: "Test Work Order 1",
          expectedCompletionDate: "2021/12/01",
          priority: "200",
        },
      ];
      sampleList.forEach((prod) => {
        sheetData.push([
          prod.serialNumber,
          prod.workOrderName,
          prod.expectedCompletionDate,
          prod.priority,
        ]);
      });
  
      var today = new Date();
      var jsonData = {
        workbook:
          "Sample Work Orders Spreadsheet " +
          today.getDate() +
          "-" +
          (today.getMonth() + 1) +
          "-" +
          today.getFullYear() +
          ".xlsx",
        sheets: [{ name: "Work Orders", data: sheetData }],
      };
      createAndDownloadWorkbook(jsonData);
    }

    async saveNewOrder(){
      try {
        let res = await fetch("/saveNewOrder", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            shippingAddress: this.state.selectedOrderShippingAddress.replace("'","''"),
            shippingDate: this.state.selectedOrderShippingDate,
            purchaseOrder: this.state.selectedOrderPO,
          })
        });
  
        let result = await res.json();
        if (result.success===true) {
        } else if (result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async saveSelectedOrder(){
      try {
        let res = await fetch("/saveSelectedOrder", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: this.state.selectedOrderID,
            shippingAddress: this.state.selectedOrderShippingAddress.replace("'","''"),
            shippingDate: this.state.selectedOrderShippingDate,
            purchaseOrder: this.state.selectedOrderPO,
          })
        });
  
        let result = await res.json();
        if (result.success===true) {
        } else if (result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    selectCustomer(name){
      this.setInputValue("showCustomerContractList", true)
      this.setInputValue("selectedCustomerName", name)
      this.getContracts(0, 10, [name, ""])
    }

    closeSelectedCustomer(){
      this.closeSelectedContract()
      this.setInputValue("showCustomerContractList", false)
      this.setInputValue("selectedCustomerName", "")
      this.setInputValue("contractsList", [])
    }

    closeSelectedContract(){
      this.setInputValue("selectedContractIndex",-1)
      this.setInputValue("selectedContractId", -1)
      this.setInputValue("showContract", false)
    }

    openActiveCablesOrderEditMenu(index){
      this.setInputValue("selectedOrderIndex", index)
      this.setInputValue("selectedOrderShippingAddress", this.state.cablePurchaseOrders[index].shippingAddress.name)
      this.setInputValue("selectedOrderShippingDate", this.state.cablePurchaseOrders[index].shippingDate)
      this.setInputValue("selectedOrderPO", this.state.cablePurchaseOrders[index].pO)
      this.setInputValue("selectedOrderID", this.state.cablePurchaseOrders[index].id)
      this.setInputValue("workOrders", this.state.cablePurchaseOrders[index].workOrders)
      this.setInputValue("openEditActiveOrder", true)
    }

    openActiveRepairsOrderEditMenu(index){
      this.setInputValue("selectedOrderIndex", index)
      this.setInputValue("selectedOrderShippingAddress", this.state.repairPurchaseOrders[index].shippingAddress.name)
      this.setInputValue("selectedOrderShippingDate", this.state.repairPurchaseOrders[index].shippingDate)
      this.setInputValue("selectedOrderPO", this.state.repairPurchaseOrders[index].pO)
      this.setInputValue("selectedOrderID", this.state.repairPurchaseOrders[index].id)
      this.setInputValue("workOrders", this.state.repairPurchaseOrders[index].workOrders)
      this.setInputValue("openEditActiveOrder", true)
    }

    createActiveOrder(type){
      this.setInputValue("selectedOrderIndex", -1)
      this.setInputValue("selectedOrderShippingAddress", "")
      this.setInputValue("selectedOrderShippingDate", "")
      this.setInputValue("selectedOrderPO", "")
      this.setInputValue("selectedOrderID", "")
      this.setInputValue("workOrders", [])
      this.setInputValue("newOrder",true)
      this.setInputValue("newOrderType",type)
      this.setInputValue("openEditActiveOrder", true)
    }

    closeActiveOrderEditMenu(){
      this.closeWorkOrder()
      this.setInputValue("selectedOrderIndex", -1)
      this.setInputValue("selectedOrderShippingAddress", "")
      this.setInputValue("selectedOrderShippingDate", "")
      this.setInputValue("selectedOrderPO", "")
      this.setInputValue("selectedOrderID", -1)
      this.setInputValue("workOrders", [])
      this.setInputValue("openEditActiveOrder", false)
      this.setInputValue("newOrder",false)
      this.setInputValue("newOrderType","")
    }

    selectWorkOrder(index){
      this.setInputValue("selectedWorkOrderID", this.state.repairPurchaseOrders[this.state.selectedOrderIndex].workOrders[index].id)
      this.setInputValue("selectedWorkOrderSerialNumber", this.state.repairPurchaseOrders[this.state.selectedOrderIndex].workOrders[index].serialNumber)
      this.setInputValue("selectedWorkOrderCreationDate", this.state.repairPurchaseOrders[this.state.selectedOrderIndex].workOrders[index].creationDate)
      this.setInputValue("selectedWorkOrderName", this.state.repairPurchaseOrders[this.state.selectedOrderIndex].workOrders[index].workOrderName)
      this.setInputValue("selectedWorkOrderExpectedCompletionDate", this.state.repairPurchaseOrders[this.state.selectedOrderIndex].workOrders[index].expectedCompletionDate)
      this.setInputValue("selectedWorkOrderPriority", this.state.repairPurchaseOrders[this.state.selectedOrderIndex].workOrders[index].priority)
      this.setInputValue("selectedWorkOrderCurrentStage", this.state.repairPurchaseOrders[this.state.selectedOrderIndex].workOrders[index].currentStage.name)
      this.setInputValue("selectedWorkOrderJobType", this.state.repairPurchaseOrders[this.state.selectedOrderIndex].workOrders[index].jobType.name)
      this.setInputValue("selectedWorkOrderLastTouchedBy", this.state.repairPurchaseOrders[this.state.selectedOrderIndex].workOrders[index].lastTouchedBy.fullName)
      this.setInputValue("openEditActiveWorkOrder", true)
    }

    closeWorkOrder(){
      this.setInputValue("selectedWorkOrderID", -1)
      this.setInputValue("selectedWorkOrderSerialNumber", "")
      this.setInputValue("selectedWorkOrderCreationDate", "")
      this.setInputValue("selectedWorkOrderName", "")
      this.setInputValue("selectedWorkOrderExpectedCompletionDate", "")
      this.setInputValue("selectedWorkOrderPriority", 500)
      this.setInputValue("selectedWorkOrderCurrentStage", "")
      this.setInputValue("selectedWorkOrderJobType", "")
      this.setInputValue("selectedWorkOrderLastTouchedBy", "")
      this.setInputValue("openEditActiveWorkOrder", false)
      this.setInputValue("newWorkOrder", false)
    }

    createNewWorkOrder(){
      this.setInputValue("selectedWorkOrderID", -1)
      this.setInputValue("selectedWorkOrderSerialNumber", "")
      this.setInputValue("selectedWorkOrderCreationDate", "")
      this.setInputValue("selectedWorkOrderName", "")
      this.setInputValue("selectedWorkOrderExpectedCompletionDate", "")
      this.setInputValue("selectedWorkOrderPriority", 500)
      this.setInputValue("selectedWorkOrderCurrentStage", "")
      this.setInputValue("selectedWorkOrderJobType", "")
      this.setInputValue("selectedWorkOrderLastTouchedBy", "")
      this.setInputValue("newWorkOrder", true)
      this.setInputValue("openEditActiveWorkOrder", true)
    }

    replaceCommas(address){
      let returnVal = address
      if (returnVal.includes(", , ")){
        returnVal = returnVal.replace(", , ",", ")
        this.replaceCommas(returnVal)
      }
      return returnVal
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
                  <Box flexDirection="column" display="flex" width="100%" justifyContent="space-between">    
                    <Box p={2}>
                      <h3>Choose a customer:</h3>
                      <DropdownList
                        filter
                        value={this.state.selectedCustomerName}
                        data={this.state.allCustomers.map(customer => customer.name)}
                        onChange={(val) => this.selectCustomer(val)}
                      />
                    </Box>

                    {this.state.showCustomerContractList?
                    <Box p={2}>
                      <h3>Choose SLA associated with the selected customer:</h3>
                      <TableControlled
                        columns={this.state.contractColumns}
                        data={this.state.contractsList?this.state.contractsList:[]}
                        fetchData={(pageIndex, pageSize, filters) =>
                          this.getContracts(pageIndex,pageSize,filters)
                        }
                        pageCount={this.state.contractsPageCount}
                        filters={[this.state.selectedCustomerName, ""]}
                        loading={this.state.loadingContractsTable}
                        getRowProps={(row) => ({
                          className: "clickable",
                          onClick: () => {
                            this.setInputValue("selectedContractIndex", row.index)
                            this.setInputValue("selectedContractId", this.state.contractsList[row.index].id)
                            this.getCablePurchaseOrdersForContract(this.state.contractsList[row.index].id)
                            this.getRepairPurchaseOrdersForContract(this.state.contractsList[row.index].id)
                            this.setInputValue("showContract", true)
                          },
                        })}
                      />

                      {this.state.showContract?
                      <Box p={2} justifyContent="space-between" display="flex" flexDirection="column">
                        <Collapsible
                          closedContainerClass="box stretch"
                          closed={
                            <div className="grid2by2">
                              <h2>Cables</h2>
  
                              <div className="centered">
                                {" "}
                                <i className="fas fa-plus"></i>{" "}
                              </div>
                            </div>
                          }
                          containerClass="transparent box stretch"
                          open={
                            <Box p={2} justifyContent="space-between" display="flex" flexDirection="column">

                              <Box p={2}>
                                <h3>Cable Orders for this SLA:</h3>
                              </Box>
                              
                              <Table
                                columns={this.state.activeOrdersColumns}
                                data={this.state.cablePurchaseOrders?this.state.cablePurchaseOrders:[]}
                                getRowProps={(row) => ({
                                  className: "clickable",
                                  onClick: () => {
                                    this.openActiveCablesOrderEditMenu(row.index)
                                  },
                                })}
                              />

                              <SubmitButton
                                text="Create Purchase Order"
                                onClick={() => this.createActiveOrder("cable")}
                              />

                            </Box>
                          }
                        />
                        <Collapsible
                          closedContainerClass="box stretch"
                          closed={
                            <div className="grid2by2">
                              <h2>Repairs</h2>
  
                              <div className="centered">
                                {" "}
                                <i className="fas fa-plus"></i>{" "}
                              </div>
                            </div>
                          }
                          containerClass="transparent box stretch"
                          open={
                            <Box p={2} justifyContent="space-between" display="flex" flexDirection="column">

                              <Box p={2}>
                                <h3>Repair Orders for this SLA:</h3>
                              </Box>
                              
                              <Table
                                columns={this.state.activeOrdersColumns}
                                data={this.state.repairPurchaseOrders?this.state.repairPurchaseOrders:[]}
                                getRowProps={(row) => ({
                                  className: "clickable",
                                  onClick: () => {
                                    this.openActiveRepairsOrderEditMenu(row.index)
                                  },
                                })}
                              />

                              <SubmitButton
                                text="Create Purchase Order"
                                onClick={() => this.createActiveOrder("repair")}
                              />

                            </Box>
                          }
                        />

                        <SubmitButton
                          text="Close Selected SLA"
                          onClick={() => this.closeSelectedContract()}
                        />
                      </Box>
                      :<></>}

                      <SubmitButton
                        text="Close Selected Customer"
                        onClick={() => this.closeSelectedCustomer()}
                      />
                    </Box>
                    :<></>}
                  </Box>
                  

                  <PopUp
                    openStateVariable={this.state.openEditActiveOrder}
                    onCloseFunction={() => this.setInputValue("openEditActiveOrder",false)}
                    largeScreen={this.state.largeScreen}
                    dialogContent={
                      <Box display="flex" flexDirection="column">
                        <Box p={2}>
                          {this.state.newOrder===true?<h3>New Purchase Order Details:</h3>:<h3>Selected Purchase Order Details:</h3>}
                        </Box>
                        <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                          <Box display="flex" flexDirection="column" width={200}>
                            <span>Shipping Address:</span>
                            <DropdownList
                              filter
                              data={this.state.shippingAddresses.map(shippingAddress => shippingAddress.name.replace(", , ",", "))}
                              value={this.state.selectedOrderShippingAddress.replace(", , ",", ")}
                              onChange={(val) => {
                                this.setInputValue("selectedOrderShippingAddress",val)
                              }}
                            />
                          </Box>
                          <Box p={2}>
                            <TextBox
                              label="Expected Shipping Date"
                              type="date-local"
                              value={this.state.selectedOrderShippingDate}
                              onChange={event => {
                                const { value } = event.target;
                                this.setInputValue("selectedOrderShippingDate", value);
                              }}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                          <Box p={2}>
                            <TextBox
                              label="Purchase Order"
                              type="text"
                              value={this.state.selectedOrderPO}
                              onChange={event => {
                                const { value } = event.target;
                                this.setInputValue("selectedOrderPO", value);
                              }}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                        </Box>

                        <Box p={2}>
                          <strong>Associated Work Orders:</strong>
                        </Box>

                        <Box p={2}>
                          <Table
                            columns={this.state.workOrdersColumns}
                            data={this.state.workOrders}
                            getRowProps={(row) => ({
                              className: "clickable",
                              onClick: () => { 
                                this.selectWorkOrder(row.index)
                              },
                            })}
                          ></Table>
                        </Box>
                    
                        <Box display="flex" flexDirection="row" justifyContent="center" flexWrap="wrap">
                          <div className="mb-3">
                            <label htmlFor="formFile" className="form-label">
                              Select & Upload Work Orders Spreadsheet For This Purchase:
                            </label>
                            <input
                              className="form-control"
                              type="file"
                              id="formFile"
                              onChange={(event) =>
                                this._isMounted && this.setState(
                                  {
                                    workOrdersSheetToUpload: event.target.files[0],
                                    workOrdersLoadingProgressValue: 0,
                                    workOrdersLoadingCurrentIndex: 0,
                                  }
                                )
                              }
                            />
                          </div>
                          <Box p={2}>
                            <SubmitButton
                              disabled={this.state.disableContinueWorkOrdersScan}
                              text={this.state.workOrdersLoadingProgressValue===0?"Scan Work Orders Spreadsheet":"Continue Scan of Uploaded File"}
                              onClick={() => this.HandleUploadWorkOrdersSheet()}
                            />
                          </Box>
                          <Box p={2}>
                            <SubmitButton
                              text="Download Sample Work Orders Spreadsheet"
                              onClick={() => this.downloadSampleSheet()}
                            />
                          </Box>
                        </Box>

                        <Box p={2} alignSelf="center">
                          <strong>OR</strong>
                        </Box>

                        <Box p={2} justifyContent="space-around">
                          <SubmitButton
                            text="Create New Work Order For This Purchase"
                            onClick={() => {
                              this.createNewWorkOrder()
                            }}
                          />
                        </Box>
                        
                        <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                          <Box p={2}>
                            <SubmitButton
                              text={this.state.newOrder===true?"Save New Purchase Order":"Save Selected Purchase Order"}
                              onClick={() => {
                                if (this.state.newOrder===true){
                                  this.saveNewOrder()
                                } else {
                                  this.saveSelectedOrder()
                                }
                                this.closeActiveOrderEditMenu()
                              }}
                            />
                          </Box>
                          <Box p={2}>
                            <SubmitButton
                              text="Close"
                              onClick={() => {
                                this.closeActiveOrderEditMenu()
                              }}
                            />
                          </Box>
                        </Box>
                      </Box>
                    }
                  />

                  <PopUp
                    openStateVariable={this.state.openEditActiveWorkOrder}
                    onCloseFunction={() => this.closeWorkOrder()}
                    largeScreen={this.state.largeScreen}
                    dialogContent={
                      <Box display="flex" flexDirection="column">
                        <Box p={2}>
                          {this.state.newWorkOrder===true?<h3>New Work Order Details:</h3>:<h3>Selected Work Order Details:</h3>}
                        </Box>
                        <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                          <Box p={2}>
                            <TextBox
                              label="Serial Number"
                              type="text"
                              value={this.state.selectedWorkOrderSerialNumber?this.state.selectedWorkOrderSerialNumber:""}
                              onChange={event => {
                                const { value } = event.target;
                                this.setInputValue("selectedWorkOrderSerialNumber", value);
                              }}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                          <Box p={2}>
                            <TextBox
                              label="Creation Date"
                              type="date-local"
                              value={this.state.selectedWorkOrderCreationDate?this.state.selectedWorkOrderCreationDate:""}
                              onChange={event => {
                                const { value } = event.target;
                                this.setInputValue("selectedWorkOrderCreationDate", value);
                              }}
                              disabled={true}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                          <Box p={2}>
                            <TextBox
                              label="Work Order Name"
                              type="text"
                              value={this.state.selectedWorkOrderName?this.state.selectedWorkOrderName:""}
                              onChange={event => {
                                const { value } = event.target;
                                this.setInputValue("selectedWorkOrderName", value);
                              }}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                          <Box p={2}>
                            <TextBox
                              label="Expected Completion Date"
                              type="date-local"
                              value={this.state.selectedWorkOrderExpectedCompletionDate?this.state.selectedWorkOrderExpectedCompletionDate:""}
                              onChange={event => {
                                const { value } = event.target;
                                this.setInputValue("selectedWorkOrderExpectedCompletionDate", value);
                              }}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                          <Box p={2}>
                            <TextBox
                              label="Priority Level"
                              type="number"
                              value={this.state.selectedWorkOrderPriority?this.state.selectedWorkOrderPriority:500}
                              onChange={event => {
                                const { value } = event.target;
                                this.setInputValue("selectedWorkOrderPriority", value);
                              }}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                          <Box display="flex" flexDirection="column" width={200}>
                            <span>Current Stage:</span>
                            <DropdownList
                              data={this.state.allWorkOrderStages.map(stage => stage.name)}
                              value={this.state.selectedWorkOrderCurrentStage?this.state.selectedWorkOrderCurrentStage:""}
                              onChange={(val) => {
                                this.setInputValue("selectedWorkOrderCurrentStage",val)
                              }}
                            />
                          </Box>
                          <Box p={2}>
                            <TextBox
                              label="Last Touched By"
                              type="text"
                              value={this.state.selectedWorkOrderLastTouchedBy?this.state.selectedWorkOrderLastTouchedBy:""}
                              onChange={event => {
                                const { value } = event.target;
                                this.setInputValue("selectedWorkOrderLastTouchedBy", value);
                              }}
                              disabled={true}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                        </Box>
                        
                        <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                          <Box p={2}>
                            <SubmitButton
                              text={this.state.newWorkOrder===true?"Save New Work Order":"Save Selected Work Order"}
                              onClick={() => {
                                this.closeWorkOrder()
                              }}
                            />
                          </Box>
                          <Box p={2}>
                            <SubmitButton
                              text="Close"
                              onClick={() => {
                                this.closeWorkOrder()
                              }}
                            />
                          </Box>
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

export default Defence