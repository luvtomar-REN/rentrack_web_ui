import React from "react";
import "./react-tabs.css";
import SubmitButton from "../reusableComponents/SubmitButton";
import Table from "../reusableComponents/ReactTable";
import { alertService } from "../common/alert.service";
import { Box, Grid, FormControlLabel, Checkbox } from "@material-ui/core";
import PopUp from "../reusableComponents/PopUp";
import { timeout } from "rxjs/operators";
import { DropdownList, Multiselect } from "react-widgets";
import TableControlled from "../reusableComponents/TableControlled";
import { Tab, Tabs, TabList, TabPanel } from "react-tabs";
import TextBox from "../reusableComponents/TextBox";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import Tooltip from "@material-ui/core/Tooltip";
import Collapsible from "../reusableComponents/Collapsible";

class PortalManagement extends React.Component {
    constructor(props){
      super(props);
      this._isMounted = false;
      this.state= {
        loadedDetails: false,
        largeScreen: true,

        //router call result lists
        salesStaff:[],
        shippingAddresses:[],
        filteredAddresses:[],
        allCities:[],
        allStates:[],
        activeOrders:[],

        //tab control
        tabIndex: 0,

        //Selected customer from list
        selectedCustomer:"",

        //contract list table per customer state variables
        contractListColumns:[
          {
            Header: "Name",
            accessor: "name"
          },
        ],
        contractsList:[],
        viewMotoBSC: false,

        //detailed contract view state variables
        selectedContractIndex: -1,
        viewMotoBSCContractDetails: false,
        selectedSalesStaffMember: "",

        //technicians table state variables
        techniciansList:[],
        techniciansTableColumns:[
          {
            Header:"Name",
            accessor:"name",
          },
          {
            Header:"Title",
            accessor:"title",
          },
          {
            Header: "",
            accessor: "delete",
          },
        ],

        //add / edit technician state variables
        openAddEditTechnician: false, 
        newTechnician: false,
        selectedTechnicianIndex: -1,
        selectedTechnicianFirstName:"",
        selectedTechnicianLastName:"",
        selectedTechnicianTitle:"",
        selectedTechnicianEmail:"",
        selectedTechnicianPhone:"",
        selectedTechnicianShippingAddress:"",

        //delete technician state variables
        deleteTechnicianConfirmationPopUp:false,
        technicianIndex:-1,

        //filtered shipping address state variables
        loadingFilteredAddressTable: true,
        filteredAddressPageSize: 10,
        cityFilter: "",
        stateFilter: "",
        filteredAddressesColumns:[
          {
            Header: "Address",
            accessor: "name",
          },
          {
            Header: "",
            accessor: "delete",
          },
        ],

        //delete address confirmation popup
        deleteAddressConfirmationPopUp:false,
        addressIndex:-1,

        //add / edit address
        selectedAddressIndex:-1,
        selectedAddressSuite:"",
        selectedAddressStreet1:"",
        selectedAddressStreet2:"",
        selectedAddressCity:"",
        selectedAddressStateProvince:"",
        selectedAddressCountry:"",
        selectedAddressPostalCode:"",
        selectedAddressFirstName:"",
        selectedAddressLastName:"",
        selectedAddressPhoneNumber:"",
        selectedAddressEmail:"",
        newAddress: false,
        openAddEditAddress: false,


        //active orders tables state variables
        activeOrdersColumns:[
          {
            Header:"Purchase Order",
            accessor:"pO",
          }
        ],
        loadingActiveOrdersTable: true,

        //edit active order state variables
        selectedOrderIndex: -1,
        selectedOrderShippingAddress: "",
        selectedOrderShippingDate: "",
        openEditActiveOrder:false,
      }
      this.handleInputChange = this.handleInputChange.bind(this);
      this.deleteAddressConfirmation = this.deleteAddressConfirmation.bind(this);
      this.deleteTechnicianConfirmation = this.deleteTechnicianConfirmation.bind(this);
    }

    async componentDidMount() {
        this._isMounted = true;
        this.updateDimensions();
        window.addEventListener("resize", this.updateDimensions.bind(this));
        await this.getAllCities();
        await this.getAllStates();
        await this.getSalesStaff();
        await this.getShippingAddresses();
        await this.getShippingAddressesFiltered(0,10,["",""])
        this._isMounted && this.setState({
            loadedDetails: true,
        });
    }

    async componentWillUnmount() {
      this._isMounted = false;
      window.removeEventListener("resize", this.updateDimensions.bind(this));
    }

    handleInputChange(event){
      const target = event.target;
      const value = target.type === 'checkbox' ? target.checked : target.value;
      const name = target.name;
  
      this._isMounted && this.setState(
        {
          [name]: value,
        },
      );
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
          if (property === "cityFilter" || property === "stateFilter"){
            this.applyAddressFilter()
          }
          if (property === "selectedCustomer"){
            this.applyCustomerFilter()
          }
        }
      );
    }

    applyCustomerFilter(){
      this.getContracts(0,10,[this.state.selectedCustomer])
    }

    applyAddressFilter(){
      this.getShippingAddressesFiltered(0,10,[this.state.cityFilter,this.state.stateFilter])
    }

    deleteAddressConfirmation(index){
      this.setInputValue("deleteAddressConfirmationPopUp", true)
      this.setInputValue("addressIndex",index)
    }

    deleteTechnicianConfirmation(index){
      this.setInputValue("deleteTechnicianConfirmationPopUp", true)
      this.setInputValue("technicianIndex",index)
    }

    updateContractViewDetails(index){
      this.setState({selectedContractIndex: index}, () => {
        this.getTechnicians()
        this.getContractActiveOrders(0,10)
      })
      this.setInputValue("viewMotoBSCContractDetails",true)
      this.setInputValue("tabIndex", 1);
    }

    selectTechnician(index){
      this.setInputValue("selectedTechnicianIndex", index)
      this.setInputValue("selectedTechnicianFirstName", this.state.techniciansList[index].name.split(" ")[0])
      this.setInputValue("selectedTechnicianLastName", this.state.techniciansList[index].name.split(" ")[1])
      this.setInputValue("selectedTechnicianTitle", this.state.techniciansList[index].title)
      this.setInputValue("selectedTechnicianEmail", this.state.techniciansList[index].email)
      this.setInputValue("selectedTechnicianPhone", this.state.techniciansList[index].phone)
      
      let fixedAddress = this.replaceCommas(this.state.techniciansList[index].shippingAddress.name)
      this.setInputValue("selectedTechnicianShippingAddress", fixedAddress.replace(", , ",", "))
    }

    selectAddress(index){
      this.setInputValue("selectedAddressIndex",index)
      this.setInputValue("selectedAddressSuite",this.state.filteredAddresses[index].suite)
      this.setInputValue("selectedAddressStreet1",this.state.filteredAddresses[index].street1)
      this.setInputValue("selectedAddressStreet2",this.state.filteredAddresses[index].street2)
      this.setInputValue("selectedAddressCity",this.state.filteredAddresses[index].city)
      this.setInputValue("selectedAddressStateProvince",this.state.filteredAddresses[index].stateProvince)
      this.setInputValue("selectedAddressCountry",this.state.filteredAddresses[index].country)
      this.setInputValue("selectedAddressPostalCode",this.state.filteredAddresses[index].postalCode)
      this.setInputValue("selectedAddressFirstName",this.state.filteredAddresses[index].firstName)
      this.setInputValue("selectedAddressLastName",this.state.filteredAddresses[index].lastName)
      this.setInputValue("selectedAddressPhoneNumber",this.state.filteredAddresses[index].phoneNumber)
      this.setInputValue("selectedAddressEmail",this.state.filteredAddresses[index].email)
    }

    replaceCommas(address){
      let returnVal = address
      if (returnVal.includes(", , ")){
        returnVal = returnVal.replace(", , ",", ")
        this.replaceCommas(returnVal)
      }
      return returnVal
    }

    openActiveOrderEditMenu(index){
      this.setInputValue("selectedOrderIndex", index)
      this.setInputValue("selectedOrderShippingAddress", this.state.activeOrders[index].shippingAddress.name)
      this.setInputValue("selectedOrderShippingDate", this.state.activeOrders[index].shippingDate)
      this.setInputValue("openEditActiveOrder", true)
    }

    async saveOrderUpdates(){
      try {
        let res = await fetch("/saveOrderUpdates", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body:JSON.stringify({
            customerOrderID: this.state.activeOrders[this.state.selectedOrderIndex].id,
            shippingDate: this.state.selectedOrderShippingDate,
            shippingAddress: this.state.selectedOrderShippingAddress.replace("'","''"),
          })
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully updated the active order's shipping details.")
          this.getContractActiveOrders(0,10)
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async deleteTechnician(){
      try {
        let res = await fetch("/deleteTechnician", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body:JSON.stringify({
            addressID: this.state.techniciansList[this.state.technicianIndex].id,
          })
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully deleted the technician.")
          this.getTechnicians()
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async deleteAddress(){
      try {
        let res = await fetch("/deleteAddress", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body:JSON.stringify({
            addressID: this.state.filteredAddresses[this.state.addressIndex].id,
          })
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully deleted the address.")
          this.getShippingAddresses()
          this.getShippingAddressesFiltered(0,10,["",""])
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async submitNewAddress(){
      try {
        let res = await fetch("/submitNewAddress", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body:JSON.stringify({
            suite: this.state.selectedAddressSuite?this.state.selectedAddressSuite.replace("'","''"):"",
            street1: this.state.selectedAddressStreet1.replace("'","''"),
            street2: this.state.selectedAddressStreet2?this.state.selectedAddressStreet2.replace("'","''"):"",
            city: this.state.selectedAddressCity,
            stateProvince: this.state.selectedAddressStateProvince,
            country: this.state.selectedAddressCountry,
            postalCode: this.state.selectedAddressPostalCode,
            firstName: this.state.selectedAddressFirstName?this.state.selectedAddressFirstName:"",
            lastName: this.state.selectedAddressLastName?this.state.selectedAddressLastName:"",
            email: this.state.selectedAddressEmail?this.state.selectedAddressEmail:"",
            phoneNumber: this.state.selectedAddressPhoneNumber?this.state.selectedAddressPhoneNumber:"",
            customerName: this.state.selectedCustomer.replace("'","''"),
          })
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully submitted new address.")
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async saveAddressUpdates(){
      try {
        let res = await fetch("/saveAddressUpdates", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body:JSON.stringify({
            suite: this.state.selectedAddressSuite?this.state.selectedAddressSuite.replace("'","''"):"",
            street1: this.state.selectedAddressStreet1.replace("'","''"),
            street2: this.state.selectedAddressStreet2?this.state.selectedAddressStreet2.replace("'","''"):"",
            city: this.state.selectedAddressCity,
            stateProvince: this.state.selectedAddressStateProvince,
            country: this.state.selectedAddressCountry,
            postalCode: this.state.selectedAddressPostalCode,
            firstName: this.state.selectedAddressFirstName?this.state.selectedAddressFirstName:"",
            lastName: this.state.selectedAddressLastName?this.state.selectedAddressLastName:"",
            email: this.state.selectedAddressEmail?this.state.selectedAddressEmail:"",
            phoneNumber: this.state.selectedAddressPhoneNumber?this.state.selectedAddressPhoneNumber:"",
            addressID: this.state.filteredAddresses[this.state.selectedAddressIndex].id,
          })
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully updated the selected address.")
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async saveTechnicianUpdates(){
      try {
        let res = await fetch("/saveTechnicianUpdates", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body:JSON.stringify({
            firstName: this.state.selectedTechnicianFirstName,
            lastName: this.state.selectedTechnicianLastName,
            title: this.state.selectedTechnicianTitle,
            email: this.state.selectedTechnicianEmail,
            phone: this.state.selectedTechnicianPhone,
            shippingAddress: this.state.selectedTechnicianShippingAddress.replace("'","''"),
            contractID: this.state.contractsList[this.state.selectedContractIndex].id
          })
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully updated the selected technician details.")
          this.getTechnicians()
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async submitNewTechnician(){
      try {
        let res = await fetch("/submitNewTechnician", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body:JSON.stringify({
            firstName: this.state.selectedTechnicianFirstName,
            lastName: this.state.selectedTechnicianLastName,
            title: this.state.selectedTechnicianTitle,
            email: this.state.selectedTechnicianEmail,
            phone: this.state.selectedTechnicianPhone,
            shippingAddress: this.state.selectedTechnicianShippingAddress.replace("'","''"),
            contractID: this.state.contractsList[this.state.selectedContractIndex].id
          })
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully submitted new technician.")
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async submitCPMUpdate(){
      try {
        let res = await fetch("/submitCPMUpdate", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body:JSON.stringify({
            newCPM: this.state.selectedSalesStaffMember,
            contractID: this.state.contractsList[this.state.selectedContractIndex].id,
          })
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully updated the CPM of the currently selected SLA.")
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getContracts(pageIndex, pageSize, filters) {
      this.setInputValue('contractsList',[])
      this.setInputValue('loadingContractsTable',true)
      try {
        let res = await fetch("/getContracts", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageIndex: pageIndex,
            pageSize: pageSize,
            customerFilter: filters[0].replace("'","''"),
          }),
        });
  
        let result = await res.json();
        if (result && result.success) {
          this._isMounted && this.setState({
            contractsList: result.contracts?result.contracts.filter(contract => contract.customer.name === this.state.selectedCustomer):[],
            contractsPageCount: Math.ceil(result.total / pageSize),
            contractsPageSize: pageSize
          });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
      this.setInputValue('loadingContractsTable',false)
    }
    
    async getSalesStaff(){
      try {
        let res = await fetch("/getSalesStaff", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
        if (result.salesStaff && result.success) {
          this._isMounted && this.setState({ salesStaff: result.salesStaff });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getTechnicians(){
      this.setInputValue("loadingTechniciansTable", true)
      try {
        let res = await fetch("/getTechnicians", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contractID: this.state.contractsList[this.state.selectedContractIndex].id
          }),
        });
  
        let result = await res.json();
        if (result.technicians && result.success) {
          this._isMounted && this.setState({ techniciansList: result.technicians });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      }
      catch (e) {
        console.log(e)
      }
      this.setInputValue("loadingTechniciansTable", false)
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

    async getContractActiveOrders(pageIndex, pageSize){
      this._isMounted && this.setState({loadingActiveOrdersTable: true, activeOrdersPageSize : pageSize, activeOrders: []})
      try {
        let res = await fetch("/getContractActiveOrders", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageIndex: pageIndex,
            pageSize: pageSize,
            contractID: this.state.contractsList[this.state.selectedContractIndex].id,
          })
        });
  
        let result = await res.json();
        if (result.activeOrders && result.success) {
          this._isMounted && this.setState({ activeOrders: result.activeOrders, activeOrdersPageCount: Math.ceil(result.total / pageSize) });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
        
        this.setInputValue("loadingActiveOrdersTable", false)
      } catch (e) {
        console.log(e);
      }
    }
    
    async getShippingAddressesFiltered(pageIndex, pageSize, filters){
      this._isMounted && this.setState({loadingFilteredAddressTable: true, filteredAddressPageSize : pageSize, filteredAddresses: []})
      try {
        let res = await fetch("/getShippingAddressesFiltered", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageIndex: pageIndex,
            pageSize: pageSize,
            cityFilter: filters[0],
            stateFilter: filters[1],
          })
        });
  
        let result = await res.json();
        if (result.addresses && result.success) {
          let fixedAddresses = []
          for (var i = 0; i < result.addresses.length; i++){
            let fixedAddress = this.replaceCommas(result.addresses[i].name)
            fixedAddresses.push({
              id: result.addresses[i].id,
              name: fixedAddress.replace(", , ",", "),
              suite: result.addresses[i].suite,
              street1: result.addresses[i].street1,
              street2: result.addresses[i].street2,
              city: result.addresses[i].city,
              stateProvince: result.addresses[i].stateProvince,
              country: result.addresses[i].country,
              postalCode: result.addresses[i].postalCode,
            })
          }
          this._isMounted && this.setState({ filteredAddresses: fixedAddresses, filteredAddressesPageCount: Math.ceil(result.total / pageSize) });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
        
        this.setInputValue("loadingFilteredAddressTable", false)
      } catch (e) {
        console.log(e);
      }
    }
    
    async getAllCities(){
      try {
        let res = await fetch("/getAllCities", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
        if (result.cities && result.success) {
          this._isMounted && this.setState({ allCities: result.cities });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
    
    async getAllStates(){
      try {
        let res = await fetch("/getAllStates", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
        if (result.states && result.success) {
          this._isMounted && this.setState({ allStates: result.states.filter(item => { return !(item.state_province.includes("ERICSSON") || item.state_province.includes("Brandenburg")) }) });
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
                <Tabs
                  className="stretch"
                  selectedIndex={this.state.tabIndex}
                  onSelect={(index) => this.setState({ tabIndex: index })}
                >          
                  <TabList>
                      <Tab><h5>Customers / SLAs</h5></Tab>
                      <Tab><h5>{this.state.selectedCustomer} SLA Details</h5></Tab>
                  </TabList>

                  <TabPanel>
                    <div className="transparent box stretch">
                      <Box flexDirection="column" display="flex" width="100%" p={2}>
                        <Box p={2}>
                          <h4>Select a customer to view their current SLAs:</h4>
                          <DropdownList
                            data={["VZW Moto BSC", "Verizon NBD"]}
                            disabled={["Verizon NBD"]}
                            onChange={(val) => {
                              this.setInputValue("selectedCustomer",val)
                              if (val === "VZW Moto BSC"){
                                this.setInputValue("viewMotoBSC",true)
                              } else {
                                this.setInputValue("viewMotoBSC",false)
                              }
                            }}
                          />
                        </Box>

                        {this.state.viewMotoBSC?
                        <TableControlled
                          columns={this.state.contractListColumns}
                          data={this.state.contractsList}
                          fetchData={(pageIndex, pageSize, filters) => {
                            this.getContracts(pageIndex, pageSize, filters)
                          }}
                          filters={[this.state.selectedCustomer]}
                          pageCount={this.state.contractsPageCount}
                          pageSize={this.state.contractsPageSize}
                          loading={this.state.loadingContractsTable}
                          getRowProps={(row) => ({
                            className: "clickable",
                            onClick: () => {
                              this.updateContractViewDetails(row.index);
                            },
                          })}
                        />
                        :<></>}
                      </Box>
                    </div>
                  </TabPanel>


                  <TabPanel>
                    {this.state.viewMotoBSCContractDetails?
                    <>

                      <Collapsible
                        closedContainerClass="box stretch"
                        closed={
                          <div className="grid2by2">
                            <h2>CPM In Charge</h2>

                            <div className="centered">
                              {" "}
                              <i className="fas fa-plus"></i>{" "}
                            </div>
                          </div>
                        }
                        open={
                          <div className="transparent box stretch">
                            <Box flexDirection="column" display="flex" width="100%" p={2}>
                              <Box p={2} display="flex" flexDirection="row">
                                <h3>CPM In Charge: {this.state.contractsList[this.state.selectedContractIndex].contact.name}</h3>
                              </Box>
                              <Box p={2} display="flex" flexDirection="column">
                                <span>Update CPM:</span>
                                <DropdownList
                                  filter
                                  containerClassName="dropdown-list"
                                  data={this.state.salesStaff.map(staffMember => staffMember.name)}
                                  value={this.state.selectedSalesStaffMember}
                                  onChange={(val) => {
                                    this.setInputValue("selectedSalesStaffMember",val)
                                  }}
                                />
                              </Box>
                              <Box p={2}>
                                <SubmitButton
                                  text="Save"
                                  onClick={() => {
                                    this.submitCPMUpdate()
                                    this.getContracts(0,10,[this.state.selectedCustomer])
                                  }}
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
                            <h2>Technicians</h2>

                            <div className="centered">
                              {" "}
                              <i className="fas fa-plus"></i>{" "}
                            </div>
                          </div>
                        }
                        open={
                          <div className="transparent box stretch">
                            <Box flexDirection="column" display="flex" width="100%" p={2}>
                              <Box p={2}>
                                <h3>Technicians:</h3>
                              </Box>

                              <Box p={2}>
                                <SubmitButton
                                  text="Add Technician"
                                  onClick={() => {
                                    this.setInputValue("newTechnician", true)
                                    this.setInputValue("openAddEditTechnician",true)
                                  }}
                                />
                              </Box>

                              <TableControlled
                                deleteFunction={this.deleteTechnicianConfirmation}
                                columns={this.state.techniciansTableColumns}
                                data={this.state.techniciansList}
                                fetchData={() => {
                                  this.getTechnicians()
                                }}
                                loading={this.state.loadingTechniciansTable}
                                pageCount={this.state.techniciansPageCount}
                                getRowProps={(row) => ({
                                  className: "clickable",
                                  onClick: () => {
                                    this.setInputValue("newTechnician", false)
                                    this.selectTechnician(row.index)
                                    this.setInputValue("openAddEditTechnician",true)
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
                            <h2>Shipping Addresses</h2>

                            <div className="centered">
                              {" "}
                              <i className="fas fa-plus"></i>{" "}
                            </div>
                          </div>
                        }
                        open={
                          <div className="transparent box stretch">
                            <Box flexDirection="column" display="flex" width="100%" p={2}>
                              <Box p={2}>
                                <h3>Shipping Addresses:</h3>
                              </Box>

                              <Box flexDirection={this.state.largeScreen?"row":"column"} display="flex">

                                <Box p={2}>
                                  <h5>Filters:</h5>
                                </Box>
                                
                                <Box flexDirection={this.state.largeScreen?"row":"column"} display="flex" flexWrap="wrap">
                                  <Box flexDirection="row" display="flex">
                                    <Box p={2} flexDirection="column" display="flex">
                                      <h5>City:</h5>
                                    </Box>
                                    <Box width={200} p={2}>
                                      <DropdownList
                                        filter
                                        containerClassName="dropdown-list"
                                        data={this.state.allCities.map(item => {return item.city})}
                                        value={this.state.cityFilter}
                                        onChange={(val) => {
                                          this.setInputValue("cityFilter",val)
                                        }}
                                      />
                                    </Box>
                                  </Box>
                                  
                                  <Box flexDirection="row" display="flex">
                                    <Box p={2} flexDirection="column" display="flex">
                                      <h5>State / Province:</h5>
                                    </Box>
                                    <Box width={200} p={2}> 
                                      <DropdownList
                                        filter
                                        containerClassName="dropdown-list"
                                        data={this.state.allStates.map(item => {return item.state_province})}
                                        value={this.state.stateFilter}
                                        onChange={(val) => {
                                          this.setInputValue("stateFilter",val)
                                          this.applyAddressFilter()
                                        }}
                                      />
                                    </Box>
                                  </Box>
                                </Box>

                                <SubmitButton
                                  text="Clear Filters"
                                  onClick={() => {
                                    this.setInputValue("stateFilter","")
                                    this.setInputValue("cityFilter","")
                                  }}
                                />
                              </Box>

                              <Box p={2}>
                                <SubmitButton
                                  text="Add Address"
                                  onClick={() => {
                                    this.setInputValue("newAddress", true)
                                    this.setInputValue("openAddEditAddress",true)
                                  }}
                                />
                              </Box>
                              
                              <TableControlled
                                deleteFunction={this.deleteAddressConfirmation}
                                columns={this.state.filteredAddressesColumns}
                                data={this.state.filteredAddresses}
                                fetchData={(pageIndex, pageSize, filters) => {
                                  this.getShippingAddressesFiltered(pageIndex, pageSize, filters)
                                }}
                                pageSize={this.state.filteredAddressPageSize}
                                loading={this.state.loadingFilteredAddressTable}
                                pageCount={this.state.filteredAddressesPageCount}
                                filters={[this.state.cityFilter, this.state.stateFilter]}
                                getRowProps={(row) => ({
                                  className: "clickable",
                                  onClick: () => {
                                    this.setInputValue("newAddress", false)
                                    this.selectAddress(row.index)
                                    this.setInputValue("openAddEditAddress",true)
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
                            <h2>Active Orders</h2>

                            <div className="centered">
                              {" "}
                              <i className="fas fa-plus"></i>{" "}
                            </div>
                          </div>
                        }
                        open={
                          
                          <div className="transparent box stretch">
                          <Box flexDirection="column" display="flex" width="100%" p={2}>

                            <Box p={2}>
                              <h3>Active Orders for this SLA:</h3>
                            </Box>
                            
                            <TableControlled
                              columns={this.state.activeOrdersColumns}
                              data={this.state.activeOrders}
                              fetchData={(pageIndex, pageSize) => {
                                this.getContractActiveOrders(pageIndex, pageSize)
                              }}
                              pageSize={this.state.activeOrdersPageSize}
                              loading={this.state.loadingActiveOrdersTable}
                              pageCount={this.state.activeOrdersPageCount}
                              filters={[]}
                              getRowProps={(row) => ({
                                className: "clickable",
                                onClick: () => {
                                  this.openActiveOrderEditMenu(row.index)
                                },
                              })}
                            />


                          </Box>
                        </div>
                        }
                      />
                      
                      <Box p={2}>
                        <SubmitButton
                          text="Close"
                          onClick={() => {
                            this.setInputValue("viewMotoBSC",false)
                            this.setInputValue("viewMotoBSCContractDetails", false)
                            this.setInputValue("selectedSalesStaffMember", "")
                            this.setInputValue("selectedCustomer", "")
                            this.setInputValue("contractsList", [])
                            this.setInputValue("tabIndex", 0);
                          }}
                        />
                      </Box>
                    </>
                    :<div className="transparent box stretch">
                      <Box flexDirection="column" display="flex" width="100%" p={2}>
                        <h4>Select a customer then a SLA from the "Customers / SLAs" panel.</h4>
                      </Box>
                    </div>}
                  </TabPanel>
                </Tabs>

                <PopUp
                  openStateVariable={this.state.deleteTechnicianConfirmationPopUp}
                  onCloseFunction={() => this.setInputValue("deleteTechnicianConfirmationPopUp",false)}
                  title="Are you sure you want to delete this technician?"
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    <>
                      <Box p={2}>
                        <Tooltip disableFocusListener title="YES">
                          <CheckCircleIcon fontSize="large" onClick={() =>{
                            this.deleteTechnician()
                            this.setInputValue("technicianIndex",-1)
                            this.setInputValue("deleteTechnicianConfirmationPopUp",false)
                          }}/>
                        </Tooltip>
                      </Box>
                      <Box p={2}>
                        <Tooltip disableFocusListener title="NO">
                          <CancelIcon fontSize="large" onClick={() => {
                            this.setInputValue("technicianIndex",-1)
                            this.setInputValue("deleteTechnicianConfirmationPopUp",false)
                          }}/>
                        </Tooltip>
                      </Box>
                    </>
                  }
                />

                <PopUp
                  openStateVariable={this.state.deleteAddressConfirmationPopUp}
                  onCloseFunction={() => this.setInputValue("deleteAddressConfirmationPopUp",false)}
                  title="Are you sure you want to delete this shipping address?"
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    <>
                      <Box p={2}>
                        <Tooltip disableFocusListener title="YES">
                          <CheckCircleIcon fontSize="large" onClick={() =>{
                            this.deleteAddress()
                            this.setInputValue("addressIndex",-1)
                            this.setInputValue("deleteAddressConfirmationPopUp",false)
                          }}/>
                        </Tooltip>
                      </Box>
                      <Box p={2}>
                        <Tooltip disableFocusListener title="NO">
                          <CancelIcon fontSize="large" onClick={() => {
                            this.setInputValue("addressIndex",-1)
                            this.setInputValue("deleteAddressConfirmationPopUp",false)
                          }}/>
                        </Tooltip>
                      </Box>
                    </>
                  }
                />

                <PopUp
                  openStateVariable={this.state.openEditActiveOrder}
                  onCloseFunction={() => this.setInputValue("openEditActiveOrder",false)}
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    <Box display="flex" flexDirection="column">
                      <Box p={2}>
                        <h3>Selected Order Shipping Details:</h3>
                      </Box>
                      <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                        <Box display="flex" flexDirection="column" width={200}>
                          <span>Shipping Address (If the address you want to use is not listed, close this popup and add it in the "Shipping Addresses" box below "Technicians"):</span>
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
                            type="text"
                            value={this.state.selectedOrderShippingDate}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedOrderShippingDate", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                      </Box>
                      
                      <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                        <Box p={2}>
                          <SubmitButton
                            text="Save"
                            onClick={() => {
                              this.saveOrderUpdates()
                              this.setInputValue("selectedOrderIndex", -1)
                              this.setInputValue("selectedOrderShippingAddress", "")
                              this.setInputValue("selectedOrderShippingDate", "")
                              this.setInputValue("openEditActiveOrder", false)
                            }}
                          />
                        </Box>
                        <Box p={2}>
                          <SubmitButton
                            text="Close"
                            onClick={() => {
                              this.setInputValue("selectedOrderIndex", -1)
                              this.setInputValue("selectedOrderShippingAddress", "")
                              this.setInputValue("selectedOrderShippingDate", "")
                              this.setInputValue("openEditActiveOrder", false)
                            }}
                          />
                        </Box>
                      </Box>
                    </Box>
                  }
                />

                <PopUp
                  openStateVariable={this.state.openAddEditAddress}
                  onCloseFunction={() => this.setInputValue("openAddEditAddress",false)}
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    <Box display="flex" flexDirection="column">
                      <Box p={2}>
                        {this.state.newAddress===true?<h3>New Address Details:</h3>:<h3>Selected Address Details:</h3>}
                      </Box>
                      <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                        <Box p={2}>
                          <TextBox
                            label="Street 1"
                            type="text"
                            value={this.state.selectedAddressStreet1}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressStreet1", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Street 2"
                            type="text"
                            value={this.state.selectedAddressStreet2?this.state.selectedAddressStreet2:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressStreet2", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Suite"
                            type="text"
                            value={this.state.selectedAddressSuite?this.state.selectedAddressSuite:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressSuite", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="City"
                            type="text"
                            value={this.state.selectedAddressCity}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressCity", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="State / Province"
                            type="text"
                            value={this.state.selectedAddressStateProvince}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressStateProvince", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Country"
                            type="text"
                            value={this.state.selectedAddressCountry}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressCountry", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Postal / ZIP Code"
                            type="text"
                            value={this.state.selectedAddressPostalCode}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressPostalCode", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="First Name"
                            type="text"
                            value={this.state.selectedAddressFirstName?this.state.selectedAddressFirstName:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressFirstName", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Last Name"
                            type="text"
                            value={this.state.selectedAddressLastName?this.state.selectedAddressLastName:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressLastName", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Email"
                            type="text"
                            value={this.state.selectedAddressEmail?this.state.selectedAddressEmail:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressEmail", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Phone Number"
                            type="text"
                            value={this.state.selectedAddressPhoneNumber?this.state.selectedAddressPhoneNumber:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedAddressPhoneNumber", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                      </Box>
                      
                      <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                        <Box p={2}>
                          <SubmitButton
                            text="Save"
                            onClick={() => {
                              if (this.state.newTechnician===true){
                                this.submitNewAddress()
                              } else {
                                this.saveAddressUpdates()
                              }
                              this.setInputValue("selectedAddressIndex", -1)
                              this.setInputValue("selectedAddressSuite", "")
                              this.setInputValue("selectedAddressStreet1", "")
                              this.setInputValue("selectedAddressStreet2", "")
                              this.setInputValue("selectedAddressCity", "")
                              this.setInputValue("selectedAddressStateProvince", "")
                              this.setInputValue("selectedAddressCountry", "")
                              this.setInputValue("selectedAddressFirstName", "")
                              this.setInputValue("selectedAddressLastName", "")
                              this.setInputValue("selectedAddressPostalCode", "")
                              this.setInputValue("selectedAddressEmail", "")
                              this.setInputValue("selectedAddressPhoneNumber", "")
                              this.setInputValue("newAddress", false)
                              this.setInputValue("openAddEditAddress", false)
                            }}
                          />
                        </Box>
                        <Box p={2}>
                          <SubmitButton
                            text="Close"
                            onClick={() => {
                              this.setInputValue("selectedAddressIndex", -1)
                              this.setInputValue("selectedAddressSuite", "")
                              this.setInputValue("selectedAddressStreet1", "")
                              this.setInputValue("selectedAddressStreet2", "")
                              this.setInputValue("selectedAddressCity", "")
                              this.setInputValue("selectedAddressStateProvince", "")
                              this.setInputValue("selectedAddressCountry", "")
                              this.setInputValue("selectedAddressFirstName", "")
                              this.setInputValue("selectedAddressLastName", "")
                              this.setInputValue("selectedAddressPostalCode", "")
                              this.setInputValue("selectedAddressEmail", "")
                              this.setInputValue("selectedAddressPhoneNumber", "")
                              this.setInputValue("newAddress", false)
                              this.setInputValue("openAddEditAddress", false)
                            }}
                          />
                        </Box>
                      </Box>
                    </Box>
                  }
                />

                <PopUp
                  openStateVariable={this.state.openAddEditTechnician}
                  onCloseFunction={() => this.setInputValue("openAddEditTechnician",false)}
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    <Box display="flex" flexDirection="column">
                      <Box p={2}>
                        {this.state.newTechnician===true?<h3>New Technician Details:</h3>:<h3>Selected Technician Details:</h3>}
                      </Box>
                      <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                        <Box p={2}>
                          <TextBox
                            label="First Name"
                            type="text"
                            value={this.state.selectedTechnicianFirstName}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedTechnicianFirstName", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Last Name"
                            type="text"
                            value={this.state.selectedTechnicianLastName}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedTechnicianLastName", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Title"
                            type="text"
                            value={this.state.selectedTechnicianTitle}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedTechnicianTitle", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Email"
                            type="text"
                            value={this.state.selectedTechnicianEmail}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedTechnicianEmail", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Phone Number"
                            type="text"
                            value={this.state.selectedTechnicianPhone}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedTechnicianPhone", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2} width={200}>
                          <span>Primary Shipping Address: (If the address you want to use is not listed, close this popup and add it in the "Shipping Addresses" box below "Technicians")</span>
                          <DropdownList
                            filter
                            onChange={(val) => this.setInputValue("selectedTechnicianShippingAddress", val)}
                            data={this.state.shippingAddresses.map(address => {return address.name.replace(", , ",", ")})}
                            value={this.state.selectedTechnicianShippingAddress.replace(", , ",", ")}
                          />
                        </Box>
                      </Box>
                      
                      <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                        <Box p={2}>
                          <SubmitButton
                            text="Save"
                            onClick={() => {
                              if (this.state.newTechnician===true){
                                this.submitNewTechnician()
                              } else {
                                this.saveTechnicianUpdates()
                              }
                              this.setInputValue("selectedTechnicianIndex", -1)
                              this.setInputValue("selectedTechnicianFirstName", "")
                              this.setInputValue("selectedTechnicianLastName", "")
                              this.setInputValue("selectedTechnicianTitle", "")
                              this.setInputValue("selectedTechnicianEmail", "")
                              this.setInputValue("selectedTechnicianPhone", "")
                              this.setInputValue("selectedTechnicianShippingAddress", "")
                              this.setInputValue("newTechnician", false)
                              this.setInputValue("openAddEditTechnician", false)
                            }}
                          />
                        </Box>
                        <Box p={2}>
                          <SubmitButton
                            text="Close"
                            onClick={() => {
                              this.setInputValue("selectedTechnicianIndex", -1)
                              this.setInputValue("selectedTechnicianFirstName", "")
                              this.setInputValue("selectedTechnicianLastName", "")
                              this.setInputValue("selectedTechnicianTitle", "")
                              this.setInputValue("selectedTechnicianEmail", "")
                              this.setInputValue("selectedTechnicianPhone", "")
                              this.setInputValue("selectedTechnicianShippingAddress", "")
                              this.setInputValue("newTechnician", false)
                              this.setInputValue("openAddEditTechnician", false)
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

export default PortalManagement