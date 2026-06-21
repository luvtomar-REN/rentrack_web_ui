import React from "react";
import "./react-tabs.css";
import SubmitButton from "../reusableComponents/SubmitButton";
import Table from "../reusableComponents/ReactTable";
import { alertService } from "../common/alert.service";
import { Box, Grid, FormControlLabel, Checkbox, FormControl, FormGroup } from "@material-ui/core";
import PopUp from "../reusableComponents/PopUp";
import { timeout } from "rxjs/operators";
import Radio from '@material-ui/core/Radio';
import RadioGroup from '@material-ui/core/RadioGroup';
import { withStyles } from "@material-ui/core/styles";
import { red } from "@material-ui/core/colors";
import TableControlled from "../reusableComponents/TableControlled";
import Can from "../authentication/Can";
import UserStore from "../../stores/UserStore";
import { DropdownList, Multiselect } from "react-widgets";
import TextBox from "../reusableComponents/TextBox";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import Tooltip from "@material-ui/core/Tooltip";
import { Tabs, TabList, TabPanel, Tab } from "react-tabs";
import TextareaAutosize from '@material-ui/core/TextareaAutosize';

class Snags extends React.Component {
    constructor(props){
      super(props);
      this._isMounted = false;
      this.state= {
        loadedDetails: false,
        largeScreen: true,

        //snag list table
        loadingSnagsTable: false,

        //active snag filters
        locationFilter: "",
        statusFilters:[],
        activeCategoryFilters:[],

        //historical snag filters
        customerFilters:[],
        skuFilters:[],
        employeeFilters:[],
        categoryFilters:[],
        pOFilters:[],
        serialNumFilters:[],

        //sku filter
        skuFilter: "",

        //router call result lists
        allSnagStatuses:[],
        allSnagCategories:[],
        filteredSnagList:[],
        allSKUs:[],
        allCustomers:[],
        allEmployees:[],
        allDistinctPurchaseOrders:[],
        allDistinctSerialNumbers:[],

        //lists of different table columns
        snagCategoryViewableColumns:[
          {
            Header: "Snag Id",
            accessor: "id",
          },
          {
            Header: "Customer",
            accessor: "customer.name",
          },
          {
            Header: "PO",
            accessor: "pO",
          },
          {
            Header: "SKU",
            accessor: "SKU",
          },
          {
            Header: "SN",
            accessor: "serialNum",
          },
          {
            Header: "Snag Notes",
            accessor: "snagNote",
          },
          {
            Header: "Status",
            accessor: "snagStatus.name",
          },
          {
            Header: "Snag Date",
            accessor: "snagDate",
          },
          {
            Header: "Location",
            accessor: "workStation.locationName",
          },
          {
            Header: "Worker",
            accessor: "worker.name",
          },
          {
            Header: "Category",
            accessor: "snagCategory.name",
          },
        ],
        snagCategoryNotViewableColumns:[
          {
            Header: "Snag Id",
            accessor: "id",
          },
          {
            Header: "Customer",
            accessor: "customer.name",
          },
          {
            Header: "PO",
            accessor: "pO",
          },
          {
            Header: "SKU",
            accessor: "SKU",
          },
          {
            Header: "SN",
            accessor: "serialNum",
          },
          {
            Header: "Snag Notes",
            accessor: "snagNote",
          },
          {
            Header: "Status",
            accessor: "snagStatus.name",
          },
          {
            Header: "Snag Date",
            accessor: "snagDate",
          },
          {
            Header: "Location",
            accessor: "workStation.locationName",
          },
          {
            Header: "Worker",
            accessor: "worker.name",
          },
        ],


        //Selected snag state variables
        selectedSnagPopup: false,
        selectedSnagID:-1,
        selectedSnagSerialNum: '',
        selectedSnagSKU: '',
        selectedSnagStatus: '',
        selectedSnagCategory: '',
        selectedSnagNote: '',
        selectedSnagDate: '',
        selectedSnagWarranty: '',
        selectedSnagWarrantyStatus: '',

        //confirmation popup state variables
        confirmCloseFilteredSnagsPopup: false,
        confirmFixFilteredSnagsPopup: false,

        //historical snag table
        historicalSnagList: [],
        loadingHistoricalSnagTable: false,
        historicalSnagCategoryNotViewableColumns:[
          {
            Header: "Customer",
            accessor: "customer.name",
          },
          {
            Header: "PO",
            accessor: "pO",
          },
          {
            Header: "SKU",
            accessor: "SKU",
          },
          {
            Header: "SN",
            accessor: "serialNum",
          },
          {
            Header: "Initially Logged By",
            accessor: "worker.name",
          },
        ],
        historicalSnagCategoryViewableColumns:[
          {
            Header: "Customer",
            accessor: "customer.name",
          },
          {
            Header: "PO",
            accessor: "pO",
          },
          {
            Header: "SKU",
            accessor: "SKU",
          },
          {
            Header: "SN",
            accessor: "serialNum",
          },
          {
            Header: "Initially Logged By",
            accessor: "worker.name",
          },
          {
            Header: "Category",
            accessor: "snagCategory.name",
          },
        ],

        //current web app user info
        user: {},

        //historical action table per snag
        snagHistoricalActionsOpen: false,
        historicalSnagData: {},
        actionsTableColumns:[
          {
            Header: "Action Date",
            accessor: "actionDate",
          },
          {
            Header: "Action Description",
            accessor: "actionDescription",
          },
          {
            Header: "Action Performed By",
            accessor: "actionPerformedBy",
          },
        ],
      }
      this.handleInputChange = this.handleInputChange.bind(this);
    }

    async componentDidMount() {
      this._isMounted = true;
      this.updateDimensions();
      window.addEventListener("resize", this.updateDimensions.bind(this));
      await this.getSnagList(0, 10, [this.state.locationFilter, "", "", "", "", "", "", ""]);
      await this.getSnagCategories();
      await this.getSnagStatuses();
      this._isMounted && this.setState({
        loadedDetails: true,
      });
      await this.getEmployees();
      await this.getCustomerNames();
      await this.getUser();
      await this.getSKUsOnly(0, 1000, [""]);
      await this.getSnagListForHistory(0, 10, ["", "", "", "", "", "", "", ""]);
      await this.getSnagPurchaseOrders("");
      await this.getSnagSerialNumbers("");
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
        },
      );
    }

    handleInputChange(event){
      const target = event.target;
      const value = target.type === 'checkbox' ? target.checked : target.value;
      const name = target.name;
  
      this._isMounted && this.setState(
        {
          [name]: value,
        },
        () => {
          if (name === "locationFilter") {
            this.applyFilter();
          }
          if (name === "selectedSnagWarranty" && value !== "" && value){
            this.setState({selectedSnagWarrantyStatus: ""})
            this.checkWarrantyStatus()
          }
        }
      );
    }

    applySKUFilter(){
      this.getSKUsOnly(0,1000,[this.state.skuFilter])
    }

    applyFilter() {
      this.getSnagList(0, this.state.snagsPageSize, [this.state.locationFilter,this.state.statusFilters, "", "", "", this.state.activeCategoryFilters, "", ""])
    }

    applyHistoricalSnagFilter(){
      this.getSnagListForHistory(0, this.state.historicalSnagsPageSize, ["",[],this.state.customerFilters, this.state.skuFilters, this.state.employeeFilters, this.state.categoryFilters, this.state.pOFilters, this.state.serialNumFilters])
    }

    showSelectedSnag(index){
      this.setInputValue("selectedSnagID",this.state.filteredSnagList[index].id)
      this.setInputValue("selectedSnagSerialNum", this.state.filteredSnagList[index].serialNum)
      this.setInputValue("selectedSnagSKU", this.state.filteredSnagList[index].SKU)
      this.setInputValue("selectedSnagStatus", this.state.filteredSnagList[index].snagStatus.name)
      this.setInputValue("selectedSnagCategory", this.state.filteredSnagList[index].snagCategory?this.state.filteredSnagList[index].snagCategory.name:"")
      this.setInputValue("selectedSnagNote", this.state.filteredSnagList[index].snagNote)
      this.setInputValue("selectedSnagDate", this.state.filteredSnagList[index].snagDate)
      this.setInputValue("selectedSnagWarranty", this.state.filteredSnagList[index].warranty)
      this.setInputValue("selectedSnagPopup", true)
    }

    deleteExistingOrdersForFilteredSnags(){
      if (this.state.filteredSnagList.length >= 1) {
        this.state.filteredSnagList.forEach(snag => {
          this.deleteExistingOrdersForSnag(snag)
        });
      } else {
        alertService.error("The filtered snag list is empty.")
      }
    }

    createOrdersFromFilteredItems(){
      if (this.state.filteredSnagList.length >= 1) {
        let noErrors = true
        this.state.filteredSnagList.forEach(snag => {
          let index = this.state.filteredSnagList.indexOf(snag)
          if (snag.SKU === "" || !snag.SKU) {
            noErrors = false
            alertService.error("The snag item/SKU cannot be empty at row number - " + (index + 1).toString() + ".")
          }
          if (snag.pO === "" || !snag.pO) {
            noErrors = false
            alertService.error("The snag purchase order cannot be empty at row number - " + (index + 1).toString() + ".")
          }
          if (snag.serialNum === "" || !snag.serialNum) {
            noErrors = false
            alertService.error("The snag serial number cannot be empty at row number - " + (index + 1).toString() + ".")
          }
          if (noErrors === true) {
            this.createOrderFromSnag(snag)
          }
        });
      } else {
        alertService.error("The filtered snag list is empty.")
      }
    }

    viewHistoricalActions(index){
      this.getHistoricalSnagData(index)
      this.setInputValue("snagHistoricalActionsOpen", true)
    }

    async getHistoricalSnagData(index){
      try {
        let res = await fetch("/getHistoricalSnagData", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            snag: this.state.filteredSnagList[index]
          }),
        });
  
        let result = await res.json();
        if (result.historicalSnagData && result.success) {
          this._isMounted && this.setState({
            historicalSnagData: result.historicalSnagData,
          });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getSnagList(pageIndex, pageSize, filters) {
      console.log("Pulling snag list");
      this._isMounted && this.setState({loadingSnagsTable: true, snagsPageSize : pageSize, filteredSnagList: []})
      try {
        let res = await fetch("/getSnagList", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageIndex: pageIndex,
            pageSize: pageSize,
            locationFilter: filters[0],
            statusFilters: filters[1],
            customerFilter: filters[2].toString().replace("'","''"),
            skuFilter: filters[3],
            initiallyLoggedByFilter: filters[4],
            categoryFilter: filters[5],
            pOFilter: filters[6],
            serialNumFilter: filters[7],
            historical: false,
          }),
        });
  
        let result = await res.json();
        if (result.snags && result.success) {
          this._isMounted && this.setState({
            filteredSnagList: result.snags,
            snagsPageCount: Math.ceil(result.total / pageSize),
          });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
      this.setInputValue("loadingSnagsTable", false);
    }

    async getSnagStatuses(){
      try {
        let res = await fetch("/getSnagStatuses", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.snagStatuses && result.success) {
          console.log("Got snag statuses")
          this._isMounted && this.setState({ allSnagStatuses: result.snagStatuses });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getSnagCategories(){
      try {
        let res = await fetch("/getSnagCategories", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          }
        });
  
        let result = await res.json();
        if (result.snagCategories && result.success) {
          console.log("Got snag categories")
          this._isMounted && this.setState({ allSnagCategories: result.snagCategories });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getSKUsOnly(pageIndex, pageSize, filters){
      try {
        let res = await fetch("/getSKUsOnly", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageIndex: pageIndex,
            pageSize: pageSize,
            SKUFilter: filters[0],
          }),
        });
  
        let result = await res.json();
        if (result.skus && result.success) {
          console.log("Got SKUs")
          let resultSKUList = []
          result.skus.forEach(element => {
            resultSKUList.push(element)
          });
          this._isMounted && this.setState({ allSKUs: resultSKUList });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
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
          console.log("Got user")
          this._isMounted && this.setState({ user: result.user});
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getCustomerNames() {
      try {
        let res = await fetch("/getCustomerNames", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
        if (result && result.success) {
          console.log("Got customers")
          this._isMounted && this.setState({ allCustomers: result.customers });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getEmployees() {
      try {
        let res = await fetch("/getEmployees", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
        if (result && result.success) {
          console.log("Got employees")
          this._isMounted && this.setState({ allEmployees: result.employees });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getSnagListForHistory(pageIndex, pageSize, filters){
      this._isMounted && this.setState({loadingHistoricalSnagTable: true, historicalSnagsPageSize : pageSize, historicalSnagList: []})
      try {
        let res = await fetch("/getSnagList", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageIndex: pageIndex,
            pageSize: pageSize,
            locationFilter: filters[0],
            statusFilters: filters[1],
            customerFilter: filters[2].toString().replace("'","''"),
            skuFilter: filters[3],
            initiallyLoggedByFilter: filters[4],
            categoryFilter: filters[5],
            pOFilter: filters[6],
            serialNumFilter: filters[7],
            historical: true,
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          this._isMounted && this.setState({
            historicalSnagList: result.snags,
            historicalSnagsPageCount: Math.ceil(result.total / pageSize),
          }, () => 
          this.setInputValue("loadingHistoricalSnagTable", false));
        } else if (result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getSnagPurchaseOrders(poFilter){
      try {
        let res = await fetch("/getSnagPurchaseOrders", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            poFilter: poFilter
          }),
        });
  
        let result = await res.json();
        if (result && result.success) {
          this._isMounted && this.setState({ allDistinctPurchaseOrders: result.pOs.map(item => item.pO) });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getSnagSerialNumbers(sNFilter){
      try {
        let res = await fetch("/getSnagSerialNumbers", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sNFilter: sNFilter,
          }),
        });
  
        let result = await res.json();
        if (result && result.success) {
          this._isMounted && this.setState({ allDistinctSerialNumbers: result.serialNumbers.map(item => item.serialNum) });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async submitSnagItemChanges(){
      try {
        let res = await fetch("/submitSnagItemChanges", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            serialNum: this.state.selectedSnagSerialNum,
            snagWarranty: this.state.selectedSnagWarranty,
            snagStatus: this.state.selectedSnagStatus,
            snagCategory: this.state.selectedSnagCategory,
            snagSKU: this.state.selectedSnagSKU,
            snagNote: this.state.selectedSnagNote.replace("'","''"),
            snagID: this.state.selectedSnagID,
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully updated the selected snag item details.");
          this.getSnagList(0, 10, [this.state.locationFilter, "", "", "", "", "", "", ""]);
          this.getSnagListForHistory(0, 10, ["", "", "", "", "", "", "", ""]);
        } else {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async createOrderFromSnag(snag) {
      try {
        let res = await fetch("/createOrderFromSnag", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerID: snag.customer.id,
            pO: snag.pO,
            notes: snag.snagNote.replace("'","''"),
            serialNum: snag.serialNum,
            SKU: snag.SKU,
            contractID: snag.contractID,
            employeeID: this.state.user.employee_id,
            snagID: snag.id,
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully created orders out of the filtered snag item with purchase order - " + snag.pO + " and serial number - " + snag.serialNum + ".")
          this.getSnagList(0, 10, [this.state.locationFilter, "", "", "", "", "", "", ""]);
        } else {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async deleteExistingOrdersForSnag(snag) {
      try {
        let res = await fetch("/deleteExistingOrdersForSnag", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contractID: snag.contractID,
            pO: snag.pO,
            serialNum: snag.serialNum,
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully deleted existing orders for snag item with purchase order - " + snag.pO + " and serial number - " + snag.serialNum + "." )
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async closeFilteredSnags(){
      if (this.state.filteredSnagList.length == 0) {
        alertService.error("The filtered snag list is empty.")
        return;
      }
      try {
        let res = await fetch("/closeFilteredSnags", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            snagIDs: this.state.filteredSnagList.map(snag => {return snag.id})
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully set the status to Closed for all the currently filtered snags.")
          this.getSnagList(0, 10, [this.state.locationFilter, "", "", "", "", "", "", ""]);
          this.getSnagListForHistory(0, 10, ["", "", "", "", "", "", "", ""]);
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async setFilteredSnagsToFixed(){
      if (this.state.filteredSnagList.length == 0) {
        alertService.error("The filtered snag list is empty.")
        return;
      }
      try {
        let res = await fetch("/setFilteredSnagsToFixed", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            snagIDs: this.state.filteredSnagList.map(snag => {return snag.id})
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully set the status to Fixed for all the currently filtered snags.")
          this.getSnagList(0, 10, [this.state.locationFilter, "", "", "", "", "", "", ""]);
          this.getSnagListForHistory(0, 10, ["", "", "", "", "", "", "", ""]);
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async checkWarrantyStatus(){
      try {
        let res = await fetch("/checkWarrantyStatus", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            msn: this.state.selectedSnagSerialNum,
            warranty: this.state.selectedSnagWarranty,
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          this.setInputValue("selectedSnagWarrantyStatus", result.msg)
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    render(){
      const RedRadioButton = withStyles({
        root: {
            color: red[400],
            '&$checked': {
                color: red[600],
            },
        },
        checked: {},
        })((props) => <Radio color="default" {...props} />);

        if (!this.state.loadedDetails) {
          return (
            <div className="app">
              <div className="container2">Loading...</div>
            </div>
          );
        }
        return(
            <div className="app">
                <Tabs>
                  <TabList>
                    <Tab>Active Snag List</Tab>
                    <Tab>Historical Snag Data</Tab>
                  </TabList>
                  <TabPanel>
                    <div className="box stretch">
                      <Box flexDirection="column" display="flex" width="100%">

                        <Box flexDirection={this.state.largeScreen?"row":"column"} display="flex">

                          <Box flexDirection="row" display="flex">
                            <Box p={2}>
                              <h3>Location Filter:</h3>
                            </Box>
                            <div className="transparent box">
                              <FormControl component="fieldset">
                                <RadioGroup row aria-label="position" name="locationFilter" defaultValue="All" onChange={this.handleInputChange}>
                                  <FormControlLabel
                                    value="All"
                                    control={<RedRadioButton/>}
                                    label="All"
                                    labelPlacement="start"
                                  />
                                  <FormControlLabel
                                    value="Ottawa"
                                    control={<RedRadioButton/>}
                                    label="Ottawa"
                                    labelPlacement="start"
                                  />
                                  <FormControlLabel
                                    value="Dallas"
                                    control={<RedRadioButton/>}
                                    label="Dallas"
                                    labelPlacement="start"
                                  />
                                </RadioGroup>
                              </FormControl>
                            </div>
                          </Box>
                          
                          <Box flexDirection="row" display="flex">
                            <Box p={2} flexDirection="column" display="flex">
                              <h3>Status Filters:</h3>
                            </Box>
                            <Box width={200} p={2}>
                              <Multiselect
                                busySpinner={<span className="fas fa-sync fa-spin" />}
                                filter
                                data={this.state.allSnagStatuses.map((item) => {return item.name})}
                                defaultValue={this.state.statusFilters}
                                onChange={value => {
                                  this.setState({statusFilters: value}, () => this.applyFilter())
                                }}
                              />
                            </Box>
                          </Box>

                          <Can
                            role={UserStore.permissions}
                            perform="snags:edit"
                            yes={() => (
                              <Box flexDirection="row" display="flex">
                                <Box p={2} flexDirection="column" display="flex">
                                  <h3>Category Filters:</h3>
                                </Box>
                                <Box width={200} p={2}>
                                  <Multiselect
                                    busySpinner={<span className="fas fa-sync fa-spin" />}
                                    filter
                                    data={this.state.allSnagCategories.map((item) => {return item.name})}
                                    defaultValue={this.state.activeCategoryFilters}
                                    onChange={value => {
                                      this.setState({activeCategoryFilters: value}, () => this.applyFilter())
                                    }}
                                  />
                                </Box>
                              </Box>
                            )}
                            no={() => (
                              <></>
                            )} 
                          />
                          

                        </Box>
                        <Box p={2} display="flex" flexDirection="row" justifyContent="space-between">
                          <h3>Snag List:</h3>
                        </Box>
                        <Box p={2} display="flex" flexDirection={this.state.largeScreen?"row":"column"} justifyContent="space-between" flexWrap="wrap">
                          <SubmitButton
                            text="Create Orders From Filtered Snag Items"
                            onClick={() => this.createOrdersFromFilteredItems()}
                          />
                          <SubmitButton
                            text="Delete Existing CO And WO"
                            onClick={() => this.deleteExistingOrdersForFilteredSnags()}
                          />
                          <SubmitButton
                            text="Close Filtered Snag Items"
                            onClick={() => this.setInputValue("confirmCloseFilteredSnagsPopup",true)}
                          />
                          <SubmitButton
                            text="Update Filtered Snag Items To Fixed"
                            onClick={() => this.setInputValue("confirmFixFilteredSnagsPopup",true)}
                          />
                        </Box>
                        <Box>
                          <Can
                            role={UserStore.permissions}
                            perform="snags:edit"
                            yes={() => (//Specifically asked for by Tara, only the order entry team should be allowed to see the Snag category
                              <TableControlled
                                columns={this.state.snagCategoryViewableColumns}
                                data={this.state.filteredSnagList}
                                fetchData={(pageIndex, pageSize, filters) => {
                                  this.getSnagList(pageIndex, pageSize, filters)
                                }}
                                pageSize={this.state.snagsPageSize}
                                pageCount={this.state.snagsPageCount}
                                filters={[this.state.locationFilter,this.state.statusFilters, "", "", "", "", "", ""]}
                                loading={this.state.loadingSnagsTable}
                                getRowProps={(row) => {
                                  if (row.values["snagStatus.name"]==="Snagged"){
                                    return({
                                      className: "snagStatusYellow",
                                      onClick: () => {
                                        this.showSelectedSnag(row.index);
                                      },
                                    })
                                  } else if (row.values["snagStatus.name"]==="Fixed"){
                                    return({
                                      className: "snagStatusGreen",
                                      onClick: () => {
                                        this.showSelectedSnag(row.index);
                                      },
                                    })
                                  }if (row.values["snagStatus.name"]==="RETURN UNREPAIRED"){
                                    return({
                                      className: "snagStatusOrange",
                                      onClick: () => {
                                        this.showSelectedSnag(row.index);
                                      },
                                    })
                                  }if (row.values["snagStatus.name"]==="Needs Review"){
                                    return({
                                      className: "snagStatusPurple",
                                      onClick: () => {
                                        this.showSelectedSnag(row.index);
                                      },
                                    })
                                  } else if (row.values["snagStatus.name"]==="Closed"){
                                    return({
                                      className: "snagStatusBlack",
                                      onClick: () => {
                                        this.showSelectedSnag(row.index);
                                      },
                                    })
                                  }
                                }}
                              />
                            )}
                            no={() => (
                              <TableControlled
                                columns={this.state.snagCategoryNotViewableColumns}
                                data={this.state.filteredSnagList}
                                fetchData={(pageIndex, pageSize, filters) => {
                                  this.getSnagList(pageIndex, pageSize, filters)
                                }}
                                pageSize={this.state.snagsPageSize}
                                pageCount={this.state.snagsPageCount}
                                filters={[this.state.locationFilter,this.state.statusFilters, "", "", "", "", "", ""]}
                                loading={this.state.loadingSnagsTable}
                                getRowProps={(row) => {
                                  if (row.values["snagStatus.name"]==="Snagged"){
                                    return({
                                      className: "snagStatusYellow",
                                      onClick: () => {
                                        this.showSelectedSnag(row.index);
                                      },
                                    })
                                  } else if (row.values["snagStatus.name"]==="Fixed"){
                                    return({
                                      className: "snagStatusGreen",
                                      onClick: () => {
                                        this.showSelectedSnag(row.index);
                                      },
                                    })
                                  }if (row.values["snagStatus.name"]==="RETURN UNREPAIRED"){
                                    return({
                                      className: "snagStatusOrange",
                                      onClick: () => {
                                        this.showSelectedSnag(row.index);
                                      },
                                    })
                                  }if (row.values["snagStatus.name"]==="Needs Review"){
                                    return({
                                      className: "snagStatusPurple",
                                      onClick: () => {
                                        this.showSelectedSnag(row.index);
                                      },
                                    })
                                  } else if (row.values["snagStatus.name"]==="Closed"){
                                    return({
                                      className: "snagStatusBlack",
                                      onClick: () => {
                                        this.showSelectedSnag(row.index);
                                      },
                                    })
                                  }
                                }}
                              />
                            )} 
                          />
                        </Box>
                      </Box>
                    </div>
                  </TabPanel>
                  <TabPanel>
                    <div className="box stretch">
                      <Box flexDirection="column" display="flex" width="100%">
                        <Box flexDirection={this.state.largeScreen?"row":"column"} display="flex">

                          <Box p={2}>
                            <h3>Filters:</h3>
                          </Box>
                          
                          <div className="box stretch">
                            <Box flexDirection={this.state.largeScreen?"row":"column"} display="flex" flexWrap="wrap">
                              <Box flexDirection="row" display="flex">
                                <Box p={2} flexDirection="column" display="flex">
                                  <h4>Customer:</h4>
                                </Box>
                                <Box width={200} p={2}>
                                  <Multiselect
                                    busySpinner={<span className="fas fa-sync fa-spin" />}
                                    filter
                                    data={this.state.allCustomers.map((item) => {return item.name})}
                                    defaultValue={this.state.customerFilters}
                                    onChange={value => {
                                      this.setState({customerFilters: value}, () => this.applyHistoricalSnagFilter())
                                    }}
                                  />
                                </Box>
                              </Box>
                              
                              <Box flexDirection="row" display="flex">
                                <Box p={2} flexDirection="column" display="flex">
                                  <h4>SKU:</h4>
                                </Box>
                                <Box width={200} p={2}>
                                  <Multiselect
                                    busySpinner={<span className="fas fa-sync fa-spin" />}
                                    filter
                                    data={this.state.allSKUs.map((item) => {return item.sku})}
                                    defaultValue={this.state.skuFilters}
                                    onChange={value => {
                                      this.setState({skuFilters: value}, () => this.applyHistoricalSnagFilter())
                                    }}
                                  />
                                </Box>
                              </Box>
                              
                              <Box flexDirection="row" display="flex">
                                <Box p={2} flexDirection="column" display="flex">
                                  <h4>Initially Logged By:</h4>
                                </Box>
                                <Box width={200} p={2}>
                                  <Multiselect
                                    busySpinner={<span className="fas fa-sync fa-spin" />}
                                    filter
                                    data={this.state.allEmployees.map((item) => {return item.name})}
                                    defaultValue={this.state.employeeFilters}
                                    onChange={value => {
                                      this.setState({employeeFilters: value}, () => this.applyHistoricalSnagFilter())
                                    }}
                                  />
                                </Box>
                              </Box>

                              <Can
                                role={UserStore.permissions}
                                perform="snags:edit"
                                yes={() => (//Specifically asked for by Tara, only the order entry team should be allowed to see the Snag category
                                  <Box flexDirection="row" display="flex">
                                    <Box p={2} flexDirection="column" display="flex">
                                      <h4>Category:</h4>
                                    </Box>
                                    <Box width={200} p={2}>
                                      <Multiselect
                                        busySpinner={<span className="fas fa-sync fa-spin" />}
                                        filter
                                        data={this.state.allSnagCategories.map((item) => {return item.name})}
                                        defaultValue={this.state.categoryFilters}
                                        onChange={value => {
                                          this.setState({categoryFilters: value}, () => this.applyHistoricalSnagFilter())
                                        }}
                                      />
                                    </Box>
                                  </Box>
                                )}
                                no={() => (
                                  <></>
                                )} 
                              />
                              
                              <Box flexDirection="row" display="flex">
                                <Box p={2} flexDirection="column" display="flex">
                                  <h4>Purchase Order:</h4>
                                </Box>
                                <Box width={200} p={2}>
                                  <Multiselect
                                    busySpinner={<span className="fas fa-sync fa-spin" />}
                                    filter
                                    data={this.state.allDistinctPurchaseOrders}
                                    defaultValue={this.state.pOFilters}
                                    onChange={value => {
                                      this.getSnagPurchaseOrders(value)
                                      this.setState({pOFilters: value}, () => this.applyHistoricalSnagFilter())
                                    }}
                                  />
                                </Box>
                              </Box>
                              
                              <Box flexDirection="row" display="flex">
                                <Box p={2} flexDirection="column" display="flex">
                                  <h4>Serial Number:</h4>
                                </Box>
                                <Box width={200} p={2}>
                                  <DropdownList
                                    filter={true}
                                    data={this.state.allDistinctSerialNumbers}
                                    value={this.state.serialNumFilters}
                                    onSearch={value => {
                                      this.getSnagSerialNumbers(value)
                                    }}
                                    onChange={value => {
                                      this.setState({serialNumFilters: value}, () => this.applyHistoricalSnagFilter())
                                    }}
                                  />
                                </Box>
                              </Box>
                            </Box>
                          </div>
                        </Box>

                        
                        <Box p={2} display="flex" flexDirection="row" justifyContent="space-between">
                          <h3>Click on a snag to view its history:</h3>
                        </Box>

                        <Box>
                          <Can
                            role={UserStore.permissions}
                            perform="snags:edit"
                            yes={() => (//Specifically asked for by Tara, only the order entry team should be allowed to see the Snag category
                              <TableControlled
                                columns={this.state.historicalSnagCategoryViewableColumns}
                                data={this.state.historicalSnagList?this.state.historicalSnagList:[]}
                                fetchData={(pageIndex, pageSize, filters) => {
                                  this.getSnagListForHistory(pageIndex, pageSize, filters)
                                }}
                                pageSize={this.state.historicalSnagsPageSize}
                                pageCount={this.state.historicalSnagsPageCount}
                                filters={["",[],this.state.customerFilters, this.state.skuFilters, this.state.employeeFilters, this.state.categoryFilters, this.state.pOFilters, this.state.serialNumFilters]}
                                loading={this.state.loadingHistoricalSnagTable}
                                getRowProps={(row) => ({
                                  className: "clickable",
                                  onClick: () => {
                                    this.viewHistoricalActions(row.index);
                                  },
                                })}
                              />
                            )}
                            no={() => (
                              <TableControlled
                                columns={this.state.historicalSnagCategoryNotViewableColumns}
                                data={this.state.historicalSnagList?this.state.historicalSnagList:[]}
                                fetchData={(pageIndex, pageSize, filters) => {
                                  this.getSnagListForHistory(pageIndex, pageSize, filters)
                                }}
                                pageSize={this.state.historicalSnagsPageSize}
                                pageCount={this.state.historicalSnagsPageCount}
                                filters={["",[],this.state.customerFilters, this.state.skuFilters, this.state.employeeFilters, this.state.categoryFilters, this.state.pOFilters, this.state.serialNumFilters]}
                                loading={this.state.loadingHistoricalSnagTable}
                                getRowProps={(row) => ({
                                  className: "clickable",
                                  onClick: () => {
                                    this.viewHistoricalActions(row.index);
                                  },
                                })}
                              />
                            )} 
                          />
                        </Box>

                      </Box>
                    </div>
                  </TabPanel>
                </Tabs>

                <PopUp
                  openStateVariable={this.state.snagHistoricalActionsOpen}
                  onCloseFunction={()=>{this.setInputValue("snagHistoricalActionsOpen",false)}}
                  largeScreen={this.state.largeScreen}
                  title="Selected Snag History:"
                  dialogContent={
                    <Box display="flex" flexDirection="column">
                      <Box p={2}>
                        <TextBox
                          label="Snag Date"
                          type="text"
                          value={this.state.historicalSnagData.snagDate?this.state.historicalSnagData.snagDate.split("T")[0]:""}
                          disabled={true}
                          onChange={event => {
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          label="Order Fix Date"
                          type="text"
                          value={this.state.historicalSnagData.orderFixDate?this.state.historicalSnagData.orderFixDate.split("T")[0]:""}
                          disabled={true}
                          onChange={event => {
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          label="Receive Date"
                          type="text"
                          value={this.state.historicalSnagData.receiveDate?this.state.historicalSnagData.receiveDate.split("T")[0]:""}
                          disabled={true}
                          onChange={event => {
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      
                      <SubmitButton
                        text="Close"
                        onClick={() => {
                          this.setInputValue("snagHistoricalActionsOpen", false)
                        }}
                      />
                    </Box>
                  }
                />


                  <PopUp
                    openStateVariable={this.state.confirmFixFilteredSnagsPopup}
                    onCloseFunction={()=>{this.setInputValue("confirmFixFilteredSnagsPopup",false)}}
                    largeScreen={this.state.largeScreen}
                    title="Are you sure?"
                    dialogContent={
                      <Box display="flex" flexDirection="row">
                        <Box marginX={10}>
                          <Tooltip title="YES">
                            <CheckCircleIcon fontSize="large" onClick={() =>{
                              this.setFilteredSnagsToFixed()
                              this.setInputValue("confirmFixFilteredSnagsPopup",false)
                            }}/>
                          </Tooltip>
                        </Box>
                        <Box marginX={10}>
                          <Tooltip title="NO">
                            <CancelIcon fontSize="large" onClick={() => {
                              this.setInputValue("confirmFixFilteredSnagsPopup",false)
                            }}/>
                          </Tooltip>
                        </Box>
                      </Box>
                    }
                  />


                  <PopUp
                    openStateVariable={this.state.confirmCloseFilteredSnagsPopup}
                    onCloseFunction={()=>{this.setInputValue("confirmCloseFilteredSnagsPopup",false)}}
                    largeScreen={this.state.largeScreen}
                    title="Are you sure?"
                    dialogContent={
                      <Box display="flex" flexDirection="row">
                        <Box marginX={10}>
                          <Tooltip title="YES">
                            <CheckCircleIcon fontSize="large" onClick={() =>{
                              this.closeFilteredSnags()
                              this.setInputValue("confirmCloseFilteredSnagsPopup",false)
                            }}/>
                          </Tooltip>
                        </Box>
                        <Box marginX={10}>
                          <Tooltip title="NO">
                            <CancelIcon fontSize="large" onClick={() => {
                              this.setInputValue("confirmCloseFilteredSnagsPopup",false)
                            }}/>
                          </Tooltip>
                        </Box>
                      </Box>
                    }
                  />


                  
                  <PopUp
                    openStateVariable={this.state.selectedSnagPopup}
                    onCloseFunction={()=>{this.setInputValue("selectedSnagPopup",false)}}
                    largeScreen={this.state.largeScreen}
                    title="Update Selected Snag Details:"
                    dialogContent={
                      <Box display="flex" flexDirection="column">
                        <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap" paddingY={5}>
                          <Box p={2}>
                            <TextBox
                              label="Serial Number"
                              type="text"
                              value={this.state.selectedSnagSerialNum}
                              onChange={event => {
                                const { value } = event.target;
                                this.setInputValue("selectedSnagSerialNum", value);
                              }}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                          <Box marginX={2} width={200}>
                            <span>Snag Status:</span>
                            <DropdownList
                              value={this.state.selectedSnagStatus}
                              data={this.state.allSnagStatuses.map(status => {return status.name})}
                              onChange={(val) => this.setInputValue("selectedSnagStatus", val)}
                            />
                          </Box>
                          <Can
                            role={UserStore.permissions}
                            perform="snags:edit"
                            yes={() => (
                              <Box marginX={2} width={200}>
                                <span>Snag Category:</span>
                                <DropdownList
                                  value={this.state.selectedSnagCategory}
                                  data={this.state.allSnagCategories.map(category => {return category.name})}
                                  onChange={(val) => this.setInputValue("selectedSnagCategory", val)}
                                />
                              </Box>
                            )}
                            no={() => (<></>)}
                          />
                          <Box marginX={2} width={200}>
                            <span>Snag Item (SKU):</span>
                            <DropdownList
                              filter
                              name="skuFilter"
                              onChange={(val) => this.setInputValue("selectedSnagSKU", val)}
                              data={this.state.allSKUs.map((item) => {return item.sku})}
                              value={this.state.selectedSnagSKU}
                              onSearch={value => {
                                this.setState({skuFilter: value}, () => this.applySKUFilter())
                              }}
                              searchTerm={this.state.skuFilter}
                            />
                          </Box>
                          <Box p={2} display="flex" flexDirection="column">
                            <Box>
                              <span>Snag Notes:</span>
                            </Box>  
                            <Box marginLeft={this.state.largeScreen?20:0}>
                              <TextareaAutosize
                                value={this.state.selectedSnagNote} 
                                onChange={event => {
                                  const { value } = event.target;
                                  this.setInputValue("selectedSnagNote", value);
                                }}
                                rowsMin={4}
                                cols={this.state.largeScreen?50:20}
                              />
                            </Box>
                          </Box>
                          <Box flexDirection="row" display="flex">
                            <Box p={2}>
                              <span>Warranty?</span>
                            </Box>
                            <div className="transparent box">
                              <FormControl component="fieldset">
                                <RadioGroup row aria-label="position" name="selectedSnagWarranty" onChange={this.handleInputChange}>
                                  <FormControlLabel
                                    value="Y"
                                    control={<RedRadioButton/>}
                                    label="Yes"
                                    labelPlacement="start"
                                  />
                                  <FormControlLabel
                                    value="N"
                                    control={<RedRadioButton/>}
                                    label="No"
                                    labelPlacement="start"
                                  />
                                </RadioGroup>
                              </FormControl>
                            </div>
                          </Box>
                          <Box p={2} display="flex" flexDirection="column">
                            <Box>
                              <span>Warranty Status:</span>
                            </Box>  
                            <Box marginLeft={this.state.largeScreen?20:0}>
                              <TextareaAutosize
                                value={(this.state.selectedSnagWarrantyStatus && (this.state.selectedSnagWarranty === "Y" || this.state.selectedSnagWarranty === "N"))?this.state.selectedSnagWarrantyStatus:""} 
                                onChange={event => {
                                }}
                                disabled={true}
                                rowsMin={4}
                                cols={this.state.largeScreen?50:20}
                              />
                            </Box>
                          </Box>
                        </Box>
                        <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap" paddingY={5}>
                          <SubmitButton
                            text="Save"
                            onClick={() => {
                              this.submitSnagItemChanges()
                              this.setInputValue("selectedSnagPopup", false)
                            }}
                          />
                          <SubmitButton
                            text="Close"
                            onClick={() => {
                              this.setInputValue("selectedSnagPopup", false)
                              this.setInputValue("selectedSnagSerialNum", '')
                              this.setInputValue("selectedSnagStatus", '')
                              this.setInputValue("selectedSnagSKU", '')
                              this.setInputValue("selectedSnagCategory", '')
                              this.setInputValue("selectedSnagNote", '')
                              this.setInputValue("selectedSnagDate", '')
                              this.setInputValue("selectedSnagWarranty", '')
                              this.setInputValue("selectedSnagID", -1)
                            }}
                          />
                        </Box>
                      </Box>
                    }
                  />
            </div>
        )
    }
}

export default Snags