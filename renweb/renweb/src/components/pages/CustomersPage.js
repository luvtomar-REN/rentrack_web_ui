import React from "react";
import "./react-tabs.css";
import SubmitButton from "../reusableComponents/SubmitButton";
import Table from "../reusableComponents/ReactTable";
import { alertService } from "../common/alert.service";
import { Box, Grid, FormControlLabel, Checkbox } from "@material-ui/core";
import PopUp from "../reusableComponents/PopUp";
import { timeout } from "rxjs/operators";
import Collapsible from "../reusableComponents/Collapsible";
import TableControlled from "../reusableComponents/TableControlled";
import TextBox from "../reusableComponents/TextBox";
import { DropdownList, Multiselect } from "react-widgets";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import Tooltip from "@material-ui/core/Tooltip";

class Customers extends React.Component {
    constructor(props){
        super(props);
        this._isMounted = false;
        this.state= {
          loadedDetails: false,
          largeScreen: true,

          //router call state variables
          customersList:[],
          customerTypes:[],
          allShippingAddresses:[],
          allBillingAddresses:[],

          //filter state variables
          customerNameFilter: "",
          
          //customer details state variables and table
          customersColumns:[
            {
              Header: "Customer Name",
              accessor: "name",
            },
            {
              Header: "",
              accessor: "delete",
            },
          ],
          showSelectedCustomerDetails: false,
          selectedCustomerName:"",
          selectedCustomerPrefix: "",
          selectedCustomerTaxNumber: "",
          selectedCustomerTypeName: "",
          selectedCustomerBillingAddresses: [],
          selectedCustomerShippingAddresses: [],
          selectedCustomerPrimaryContactFirstName: "",
          selectedCustomerPrimaryContactLastName: "",
          selectedCustomerPrimaryContactPhoneNumber: "",
          selectedCustomerPrimaryContactEmailAddress: "",

          //msa table and state variables
          msaColumns:[
            {
              Header: "MSA",
              accessor: "msa_file"
            },
            {
              Header: "Replace",
              accessor: "replace"
            },
            {
              Header: "Download PDF",
              accessor: "download"
            },
            {
              Header: "Delete",
              accessor: "delete"
            },
          ],
          selectedCustomerIndex:-1,
          replaceMSAPopUp: false,
          MSAidToReplace: -1,

          //shipping addresses table and state variables
          shippingAddressesColumns: [
            {
              Header: "Address",
              accessor: "fullAddress"
            },
          ],
          loadingShippingAddressesTable: false,

          //billing addresses table and state variables
          billingAddressesColumns: [
            {
              Header: "Address",
              accessor: "fullAddress"
            },
          ],
          loadingBillingAddressesTable: false,

          //address edit state variables
          addressDetailsPopUp: false,
          editAddressID: -1,
          editAddressSuite: "",
          editAddressStreet1: "",
          editAddressStreet2: "",
          editAddressCity: "",
          editAddressStateProvince: "",
          editAddressCountry: "",
          editAddressPostalCode: "",
          editAddressFirstName: "",
          editAddressLastName: "",
          editAddressPhoneNumber: "",
          editAddressEmailAddress: "",

          //new address additional state variables
          newBillingAddress: false,
          newShippingAddress: false,

          //customer disable state variables
          confirmCustomerDisablePopUp: false,
          selectedCustomerToDisableIndex: -1,
        }
        this.deleteMSA = this.deleteMSA.bind(this);
        this.replaceMSA = this.replaceMSA.bind(this);
        this.disableCustomer = this.disableCustomer.bind(this);
    }

    disableCustomer(index){
      this.setState({
        selectedCustomerToDisableIndex: index,
        confirmCustomerDisablePopUp: true,
      })
    }

    replaceMSA(index){
      this.setInputValue("replaceMSAPopUp",true)
      this.setInputValue("MSAidToReplace", index)
    }
    
    deleteMSA(index){
      this.removeMSAFromCustomer(index)
    }

    async componentDidMount() {
        this._isMounted = true;
        this.updateDimensions();
        window.addEventListener("resize", this.updateDimensions.bind(this));
        await this.getCustomersAndMSA();
        await this.getBillingAddresses(0,10,[""]);
        await this.getShippingAddresses(0,10,[""]);
        await this.getCustomerTypes();
        this._isMounted && this.setState({
            loadedDetails: true,
        });
        if (this.props.preSelectedCustomerName){
          this.setInputValue("selectedCustomerName", this.props.preSelectedCustomerName)
          this.setState({
            selectedCustomerIndex: this.state.customersList.map((cust) => {return cust.name}).indexOf(this.props.preSelectedCustomerName)
          }, () => {
            this.setInputValue("selectedCustomerTypeName", this.state.customersList[this.state.selectedCustomerIndex]?
            (this.state.customersList[this.state.selectedCustomerIndex].type?
              this.state.customersList[this.state.selectedCustomerIndex].type.name:""):"")

            this.setInputValue("selectedCustomerPrefix", this.state.customersList[this.state.selectedCustomerIndex]?
            (this.state.customersList[this.state.selectedCustomerIndex].prefix?
              this.state.customersList[this.state.selectedCustomerIndex].prefix:""):"")

            this.setInputValue("selectedCustomerTaxNumber", this.state.customersList[this.state.selectedCustomerIndex]?
            (this.state.customersList[this.state.selectedCustomerIndex].tax?
              this.state.customersList[this.state.selectedCustomerIndex].tax.number:""):"")

            this.setInputValue("selectedCustomerBillingAddresses", this.state.customersList[this.state.selectedCustomerIndex]?
            (this.state.customersList[this.state.selectedCustomerIndex].billingAddresses?
              this.state.customersList[this.state.selectedCustomerIndex].billingAddresses:[]):[])

            this.setInputValue("selectedCustomerShippingAddresses", this.state.customersList[this.state.selectedCustomerIndex]?
            (this.state.customersList[this.state.selectedCustomerIndex].shippingAddresses?
              this.state.customersList[this.state.selectedCustomerIndex].shippingAddresses:[]):[])

            this.setInputValue("selectedCustomerFirstName", this.state.customersList[this.state.selectedCustomerIndex]?
            (this.state.customersList[this.state.selectedCustomerIndex].primaryContact?
              this.state.customersList[this.state.selectedCustomerIndex].primaryContact.first_name:""):"")

            this.setInputValue("selectedCustomerLastName", this.state.customersList[this.state.selectedCustomerIndex]?
            (this.state.customersList[this.state.selectedCustomerIndex].primaryContact?
              this.state.customersList[this.state.selectedCustomerIndex].primaryContact.last_name:""):"")

            this.setInputValue("selectedCustomerPhoneNumber", this.state.customersList[this.state.selectedCustomerIndex]?
            (this.state.customersList[this.state.selectedCustomerIndex].primaryContact?
              this.state.customersList[this.state.selectedCustomerIndex].primaryContact.phone:""):"")

            this.setInputValue("selectedCustomerEmailAddress", this.state.customersList[this.state.selectedCustomerIndex]?
            (this.state.customersList[this.state.selectedCustomerIndex].primaryContact?
              this.state.customersList[this.state.selectedCustomerIndex].primaryContact.email:""):"")
          })
          this.setInputValue("showSelectedCustomerDetails", true)
        }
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

    async removeMSAFromCustomer(index){
      try {
        let res = await fetch("/removeMSAFromCustomer", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            oid: this.state.customersList[this.state.selectedCustomerIndex].msas?this.state.customersList[this.state.selectedCustomerIndex].msas[index].oid:"",
            customerID: this.state.customersList[this.state.selectedCustomerIndex].id,
          })
        });
  
        let result = await res.json();
        if (result.success === true) {
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
        this.getCustomersAndMSA()
      } catch (e) {
        console.log(e);
      }
    }

    async getCustomersAndMSA(){
      try {
        let res = await fetch("/getCustomersAndMSA", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerNameFilter: this.state.customerNameFilter.replace("'","''"),
          })
        });
  
        let result = await res.json();

        if (result.customermsas && result.success === true) {
          let customersUpdated = []
          for(let i = 0; i < result.customermsas.length; i++) {
            let element = result.customermsas[i]
            let newCustomersMSAs = []
            if (element.msas){
              for (let j = 0; j < element.msas.length; j ++) {
                let element2 = element.msas[j]
                let res = await fetch("/getFile", {
                  method: "POST",
                  headers: {
                    'Content-Type':'application/json',
                  },
                  body: JSON.stringify({OID: element2.msa_file})
                })
                let oid = element2.msa_file
                //let blob = new Blob([result.data.data], { type: 'application/pdf' });
                newCustomersMSAs.push({oid:oid, msa_file: 'MSA_' + element2.msa_file + '.PDF'})
              }
            }
            customersUpdated.push({
              id: element.id, 
              name: element.name, 
              msas: newCustomersMSAs, 
              prefix: element.prefix, 
              SLA: element.SLA,
              primaryContact: element.primaryContact,
              billingAddresses: element.billingAddresses,
              shippingAddresses: element.shippingAddresses,
              tax: element.tax,
              type: element.type,
            })
          }
          this._isMounted && this.setState({ customersList: customersUpdated }, () => {});
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getShippingAddresses(pageIndex, pageSize, filters){
      this._isMounted && this.setState({loadingShippingAddressesTable: true, shippingAddressesPageSize: pageSize, allShippingAddresses: []})
      try {
        let res = await fetch("/getShippingAddresses", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageIndex: pageIndex,
            pageSize: pageSize,
            street1ZipFilter: filters[0].replace("'","''"),
          })
        });
  
        let result = await res.json();

        if (result.shippingAddresses && result.success === true) {
          this._isMounted && this.setState({ allShippingAddresses: result.shippingAddresses, shippingAddressesPageCount: Math.ceil(result.total / pageSize)});
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
      this.setInputValue("loadingShippingAddressesTable", false)
    }

    async getBillingAddresses(pageIndex, pageSize, filters){
      this._isMounted && this.setState({loadingBillingAddressesTable: true, billingAddressesPageSize: pageSize, allBillingAddresses: []})
      try {
        let res = await fetch("/getBillingAddresses", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageIndex: pageIndex,
            pageSize: pageSize,
            street1ZipFilter: filters[0].replace("'","''"),
          })
        });
  
        let result = await res.json();

        if (result.billingAddresses && result.success === true) {
          this._isMounted && this.setState({ allBillingAddresses: result.billingAddresses, billingAddressesPageCount: Math.ceil(result.total / pageSize) });
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
      this.setInputValue("loadingBillingAddressesTable", false)
    }

    async submitNewMSA(){
      let id = this.state.customersList[this.state.selectedCustomerIndex].id
      if (!this.state.PDFToUpload) {
        alertService.error("Please upload an MSA PDF file first");
        return;
      } else {
        var request = new XMLHttpRequest()
        request.open("POST", "/uploadFile", true)
        var formData = new FormData();
        formData.append("id", id)
        formData.append("file0", this.state.PDFToUpload, this.state.PDFToUpload.name)
        request.send(formData);
        setTimeout(() => {this.getCustomersAndMSA()}, 2000);
      }
    }

    closeAddress(){
      this.setInputValue("editAddressID", -1)
      this.setInputValue("editAddressSuite", "")
      this.setInputValue("editAddressStreet1", "")
      this.setInputValue("editAddressStreet2", "")
      this.setInputValue("editAddressCity", "")
      this.setInputValue("editAddressStateProvince", "")
      this.setInputValue("editAddressCountry", "")
      this.setInputValue("editAddressPostalCode", "")
      this.setInputValue("editAddressFirstName", "")
      this.setInputValue("editAddressLastName", "")
      this.setInputValue("editAddressPhoneNumber", "")
      this.setInputValue("editAddressEmailAddress", "")
      this.setInputValue("newShippingAddress",false)
      this.setInputValue("newBillingAddress",false)
      this.setInputValue("addressDetailsPopUp",false)
    }

    selectBillingAddress(index){
      this.setInputValue("editAddressID", this.state.allBillingAddresses[index].id)
      this.setInputValue("editAddressSuite", this.state.allBillingAddresses[index].suite)
      this.setInputValue("editAddressStreet1", this.state.allBillingAddresses[index].street1)
      this.setInputValue("editAddressStreet2", this.state.allBillingAddresses[index].street2)
      this.setInputValue("editAddressCity", this.state.allBillingAddresses[index].city)
      this.setInputValue("editAddressStateProvince", this.state.allBillingAddresses[index].stateProvince)
      this.setInputValue("editAddressCountry", this.state.allBillingAddresses[index].country)
      this.setInputValue("editAddressPostalCode", this.state.allBillingAddresses[index].postalCode)
      this.setInputValue("editAddressFirstName", this.state.allBillingAddresses[index].firstName)
      this.setInputValue("editAddressLastName", this.state.allBillingAddresses[index].lastName)
      this.setInputValue("editAddressPhoneNumber", this.state.allBillingAddresses[index].phoneNumber)
      this.setInputValue("editAddressEmailAddress", this.state.allBillingAddresses[index].emailAddress)
      this.setInputValue("newShippingAddress",false)
      this.setInputValue("newBillingAddress",false)
      this.setInputValue("addressDetailsPopUp",true)
    }

    selectShippingAddress(index){
      this.setInputValue("editAddressID", this.state.allShippingAddresses[index].id)
      this.setInputValue("editAddressSuite", this.state.allShippingAddresses[index].suite)
      this.setInputValue("editAddressStreet1", this.state.allShippingAddresses[index].street1)
      this.setInputValue("editAddressStreet2", this.state.allShippingAddresses[index].street2)
      this.setInputValue("editAddressCity", this.state.allShippingAddresses[index].city)
      this.setInputValue("editAddressStateProvince", this.state.allShippingAddresses[index].stateProvince)
      this.setInputValue("editAddressCountry", this.state.allShippingAddresses[index].country)
      this.setInputValue("editAddressPostalCode", this.state.allShippingAddresses[index].postalCode)
      this.setInputValue("editAddressFirstName", this.state.allShippingAddresses[index].firstName)
      this.setInputValue("editAddressLastName", this.state.allShippingAddresses[index].lastName)
      this.setInputValue("editAddressPhoneNumber", this.state.allShippingAddresses[index].phoneNumber)
      this.setInputValue("editAddressEmailAddress", this.state.allShippingAddresses[index].emailAddress)
      this.setInputValue("newShippingAddress",false)
      this.setInputValue("newBillingAddress",false)
      this.setInputValue("addressDetailsPopUp",true)
    }

    addNewShippingAddress(){
      this.setInputValue("editAddressID", -1)
      this.setInputValue("newShippingAddress",true)
      this.setInputValue("newBillingAddress",false)
      this.setInputValue("editAddressSuite", "")
      this.setInputValue("editAddressStreet1", "")
      this.setInputValue("editAddressStreet2", "")
      this.setInputValue("editAddressCity", "")
      this.setInputValue("editAddressStateProvince", "")
      this.setInputValue("editAddressCountry", "")
      this.setInputValue("editAddressPostalCode", "")
      this.setInputValue("editAddressFirstName", "")
      this.setInputValue("editAddressLastName", "")
      this.setInputValue("editAddressPhoneNumber", "")
      this.setInputValue("editAddressEmailAddress", "")
      this.setInputValue("addressDetailsPopUp",true)
    }

    addNewBillingAddress(){
      this.setInputValue("editAddressID", -1)
      this.setInputValue("newBillingAddress",true)
      this.setInputValue("newShippingAddress",false)
      this.setInputValue("editAddressSuite", "")
      this.setInputValue("editAddressStreet1", "")
      this.setInputValue("editAddressStreet2", "")
      this.setInputValue("editAddressCity", "")
      this.setInputValue("editAddressStateProvince", "")
      this.setInputValue("editAddressCountry", "")
      this.setInputValue("editAddressPostalCode", "")
      this.setInputValue("editAddressFirstName", "")
      this.setInputValue("editAddressLastName", "")
      this.setInputValue("editAddressPhoneNumber", "")
      this.setInputValue("editAddressEmailAddress", "")
      this.setInputValue("addressDetailsPopUp",true)
    }

    async saveNewAddress(){
      let addressOkay = true
      if (this.state.editAddressStreet1 === "" || !this.state.editAddressStreet1){
        alertService.error("Street 1 is required.")
        addressOkay = false
      }
      if (this.state.editAddressCity === "" || !this.state.editAddressCity){
        alertService.error("City is required.")
        addressOkay = false
      }
      if (this.state.editAddressStateProvince === "" || !this.state.editAddressStateProvince){
        alertService.error("State / Province is required.")
        addressOkay = false
      }
      if (this.state.editAddressCountry === "" || !this.state.editAddressCountry){
        alertService.error("Country is required.")
        addressOkay = false
      }
      if (this.state.editAddressPostalCode === "" || !this.state.editAddressPostalCode){
        alertService.error("Postal / ZIP Code is required.")
        addressOkay = false
      }

      if (addressOkay === true){
        try {
          let res = await fetch("/saveNewAddress", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              suite: this.state.editAddressSuite.replace("'","''"),
              street1: this.state.editAddressStreet1.replace("'","''"),
              street2: this.state.editAddressStreet2.replace("'","''"),
              city: this.state.editAddressCity.replace("'","''"),
              stateProvince: this.state.editAddressStateProvince,
              country: this.state.editAddressCountry,
              postalCode: this.state.editAddressPostalCode,
              firstName: this.state.editAddressFirstName,
              lastName: this.state.editAddressLastName,
              phoneNumber: this.state.editAddressPhoneNumber,
              emailAddress: this.state.editAddressEmailAddress,
              addressType: (this.state.newShippingAddress === true && this.state.newBillingAddress === false)?"Shipping":"Billing"
            })
          });
    
          let result = await res.json();
          if (result.success === true) {
            alertService.success("Successfully submitted the new address.")
          } else if (result && result.success === false) {
            console.log(result.msg);
          }
          this.getShippingAddresses(0,10,[""])
          this.getBillingAddresses(0,10,[""])
        } catch (e) {
          console.log(e);
        }
      }
    }

    async saveAddressUpdates(){
      let addressOkay = true
      if (this.state.editAddressStreet1 === "" || !this.state.editAddressStreet1){
        alertService.error("Street 1 is required.")
        addressOkay = false
      }
      if (this.state.editAddressCity === "" || !this.state.editAddressCity){
        alertService.error("City is required.")
        addressOkay = false
      }
      if (this.state.editAddressStateProvince === "" || !this.state.editAddressStateProvince){
        alertService.error("State / Province is required.")
        addressOkay = false
      }
      if (this.state.editAddressCountry === "" || !this.state.editAddressCountry){
        alertService.error("Country is required.")
        addressOkay = false
      }
      if (this.state.editAddressPostalCode === "" || !this.state.editAddressPostalCode){
        alertService.error("Postal / ZIP Code is required.")
        addressOkay = false
      }

      if (addressOkay === true){
        try {
          let res = await fetch("/saveAddressUpdates", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              suite: this.state.editAddressSuite.replace("'","''"),
              street1: this.state.editAddressStreet1.replace("'","''"),
              street2: this.state.editAddressStreet2.replace("'","''"),
              city: this.state.editAddressCity.replace("'","''"),
              stateProvince: this.state.editAddressStateProvince,
              country: this.state.editAddressCountry,
              postalCode: this.state.editAddressPostalCode,
              firstName: this.state.editAddressFirstName,
              lastName: this.state.editAddressLastName,
              phoneNumber: this.state.editAddressPhoneNumber,
              emailAddress: this.state.editAddressEmailAddress,
              addressID: this.state.editAddressID,
            })
          });
    
          let result = await res.json();
          if (result.success === true) {
            alertService.success("Successfully saved the selected address updates.")
          } else if (result && result.success === false) {
            console.log(result.msg);
          }
          this.getShippingAddresses(0,10,[""])
          this.getBillingAddresses(0,10,[""])
        } catch (e) {
          console.log(e);
        }
      }
    }

    openCustomerDetails(index){
      this.setInputValue("selectedCustomerIndex", index)
      this.setInputValue("selectedCustomerName", this.state.customersList[index]?this.state.customersList[index].name:"")
      this.setInputValue("selectedCustomerTypeName", this.state.customersList[index]?(this.state.customersList[index].type?this.state.customersList[index].type.name:""):"")
      this.setInputValue("selectedCustomerPrefix", this.state.customersList[index]?(this.state.customersList[index].prefix?this.state.customersList[index].prefix:""):"")
      this.setInputValue("selectedCustomerTaxNumber", this.state.customersList[index]?(this.state.customersList[index].tax?this.state.customersList[index].tax.number:""):"")
      this.setInputValue("selectedCustomerBillingAddresses", this.state.customersList[this.state.index]?
      (this.state.customersList[this.state.index].billingAddresses?
        this.state.customersList[this.state.index].billingAddresses:[]):[])
      this.setInputValue("selectedCustomerShippingAddresses", this.state.customersList[this.state.index]?
      (this.state.customersList[this.state.index].shippingAddresses?
        this.state.customersList[this.state.index].shippingAddresses:[]):[])
      this.setInputValue("selectedCustomerPrimaryContactFirstName", this.state.customersList[index]?(this.state.customersList[index].primaryContact?this.state.customersList[index].primaryContact.first_name:""):"")
      this.setInputValue("selectedCustomerPrimaryContactLastName", this.state.customersList[index]?(this.state.customersList[index].primaryContact?this.state.customersList[index].primaryContact.last_name:""):"")
      this.setInputValue("selectedCustomerPrimaryContactPhoneNumber", this.state.customersList[index]?(this.state.customersList[index].primaryContact?this.state.customersList[index].primaryContact.phone:""):"")
      this.setInputValue("selectedCustomerPrimaryContactEmailAddress", this.state.customersList[index]?(this.state.customersList[index].primaryContact?this.state.customersList[index].primaryContact.email:""):"")
      this.setInputValue("showSelectedCustomerDetails", true)
    }

    closeCustomerDetails(index){
      this.setInputValue("selectedCustomerIndex", -1)
      this.setInputValue("selectedCustomerName", "")
      this.setInputValue("selectedCustomerTypeName", "")
      this.setInputValue("selectedCustomerPrefix", "")
      this.setInputValue("selectedCustomerTaxNumber", "")
      this.setInputValue("showSelectedCustomerDetails", false)
      this.setInputValue("selectedCustomerBillingAddresses", [])
      this.setInputValue("selectedCustomerShippingAddresses", [])
      this.setInputValue("selectedCustomerPrimaryContactFirstName", "")
      this.setInputValue("selectedCustomerPrimaryContactLastName", "")
      this.setInputValue("selectedCustomerPrimaryContactPhoneNumber", "")
      this.setInputValue("selectedCustomerPrimaryContactEmailAddress", "")
    }

    async saveCustomerDetails(){
      let customerOkay = true

      if (this.state.selectedCustomerName === "" || !this.state.selectedCustomerName){
        alertService.error("The customer name is required.")
        customerOkay = false
      }
      
      if (this.state.selectedCustomerPrefix === "" || !this.state.selectedCustomerPrefix){
        alertService.error("The customer prefix is required.")
        customerOkay = false
      }
      
      if (this.state.selectedCustomerPrimaryContactFirstName === "" || !this.state.selectedCustomerPrimaryContactFirstName){
        alertService.error("The customer's primary contact first name is required.")
        customerOkay = false
      }
      
      if (this.state.selectedCustomerPrimaryContactLastName === "" || !this.state.selectedCustomerPrimaryContactLastName){
        alertService.error("The customer's primary contact last name is required.")
        customerOkay = false
      }
      
      if (this.state.selectedCustomerPrimaryContactPhoneNumber === "" || !this.state.selectedCustomerPrimaryContactPhoneNumber){
        alertService.error("The customer's primary contact phone number is required.")
        customerOkay = false
      }
      
      if (this.state.selectedCustomerPrimaryContactEmailAddress === "" || !this.state.selectedCustomerPrimaryContactEmailAddress){
        alertService.error("The customer's primary contact email address is required.")
        customerOkay = false
      }
      
      if (this.state.selectedCustomerTypeName === "" || !this.state.selectedCustomerTypeName){
        alertService.error("The customer type is required.")
        customerOkay = false
      }

      var prefixRegex = /^[A-Z]+[-]{1}$/;

      if (!prefixRegex.test(this.state.selectedCustomerPrefix)){
        alertService.error("The customer prefix must have the correct syntax/format, e.g., 'SUPPLY-'.")
        customerOkay = false
      }

      if (this.state.customersList.map(customer => customer.prefix).includes(this.state.selectedCustomerPrefix)){
        alertService.error("The updated prefix for the selected customer already exists for another customer.")
      }

      if (customerOkay === true){
        try {
          let res = await fetch("/saveCustomerDetails", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              id: this.state.customersList[this.state.selectedCustomerIndex]?this.state.customersList[this.state.selectedCustomerIndex].id:-1,
              name: this.state.selectedCustomerName.replace("'","''"),
              prefix: this.state.selectedCustomerPrefix,
              taxNumber: this.state.selectedCustomerTaxNumber,
              customerTypeName: this.state.selectedCustomerTypeName,
              billingAddresses: this.state.selectedCustomerBillingAddresses,
              shippingAddresses: this.state.selectedCustomerShippingAddresses,
              primaryContactFirstName: this.state.selectedCustomerPrimaryContactFirstName,
              primaryContactLastName: this.state.selectedCustomerPrimaryContactLastName,
              primaryContactPhone: this.state.selectedCustomerPrimaryContactPhoneNumber,
              primaryContactEmail: this.state.selectedCustomerPrimaryContactEmailAddress,
            })
          });
    
          let result = await res.json();
          if (result.success === true) {
            alertService.success("Successfully submitted the new address.")
          } else if (result && result.success === false) {
            console.log(result.msg);
          }
          this.getShippingAddresses(0,10,[""])
          this.getBillingAddresses(0,10,[""])
        } catch (e) {
          console.log(e);
        }
      }
    }

    async getCustomerTypes() {
      try {
        let res = await fetch("/getCustomerTypes", {
          method: "get",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        });
  
        let result = await res.json();
        if (result.customerTypes && result.success === true) {
          this._isMounted && this.setState({ customerTypes: result.customerTypes.map(type => type.name) });
        } else if (result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async disableSelectedCustomer(){
      let okay = true

      if (this.state.customersList[this.state.selectedCustomerToDisableIndex].SLA.total > 0){
        alertService.error("Cannot remove the selected customer due to at least one active and associated SLA.")
        okay = false
      }

      if (okay === true) {
        try {
          let res = await fetch("/disableCustomer", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              customerID: this.state.customersList[this.state.selectedCustomerToDisableIndex].id,
            })
          });
    
          let result = await res.json();
  
          if (result.success === true) {
            alertService.success("Successfully disabled the selected customer.")
          } else if (result && result.success === false) {
            alertService.error("An error occurred while disabling the selected customer - " + result.msg)
          }
        } catch (e) {
          console.log(e);
        }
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
                <Box flexDirection="column" display="flex" width="100%">
                  <Collapsible
                    closedContainerClass="box stretch"
                    closed={
                      <div className="grid2by2">
                        <h2>Customers</h2>

                        <div className="centered">
                          {" "}
                          <i className="fas fa-plus"></i>{" "}
                        </div>
                      </div>
                    }
                    containerClass="transparent box stretch"
                    open={
                      <Box flexDirection="column" display="flex" justifyContent="space-around">
                        <h3>Customers:</h3>

                        <Box p={1} flexDirection="column" display="flex" justifyContent="space-around">
                          <h6>Name Filter:</h6>
                          <TextBox
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setState({
                                customerNameFilter: value,
                              }, () => {
                                this.getCustomersAndMSA()
                              })
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>

                        <Table
                          deleteFunction={this.disableCustomer}
                          columns={this.state.customersColumns}
                          data={this.state.customersList}
                          getRowProps={(row) => ({
                            className: "clickable",
                            onClick: () => {
                              this.openCustomerDetails(row.index)
                            },
                          })}
                        />
                        <SubmitButton
                          text="Add New Customer"
                          onClick={() => this.openCustomerDetails(-1)}
                        />
                      </Box>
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
                    containerClass="transparent box stretch"
                    open={
                      <Box flexDirection="column" display="flex">
                        <Box p={1}>
                          <h3>Shipping Addresses:</h3>
                        </Box>

                        <Box p={1} flexDirection="column" display="flex" justifyContent="space-around">
                          <h6>Shipping Filter (use Street 1 + '@' + Postal Code):</h6>
                          <TextBox
                            onChange={(event) => {
                              const { value } = event.target;
                              this.getShippingAddresses(0,10,[value])
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>

                        <Box p={1}>
                          <TableControlled
                            columns={this.state.shippingAddressesColumns}
                            data={this.state.allShippingAddresses}
                            fetchData={(pageIndex, pageSize, filters) => {
                              this.getShippingAddresses(pageIndex, pageSize, filters)
                            }}
                            pageSize={this.state.shippingAddressesPageSize}
                            pageCount={this.state.shippingAddressesPageCount}
                            filters={[""]}
                            loading={this.state.loadingShippingAddressesTable}
                            getRowProps={(row) => ({
                              className: "clickable",
                              onClick: () => {
                                this.selectShippingAddress(row.index)
                              },
                            })}
                          />
                        </Box>

                        <Box p={2}>
                          <SubmitButton
                            text="Add New Shipping Address"
                            onClick={() => {
                              this.addNewShippingAddress()
                            }}
                          />
                        </Box>
                      </Box>
                    }
                  />
                  
                  <Collapsible
                    closedContainerClass="box stretch"
                    closed={
                      <div className="grid2by2">
                        <h2>Billing Addresses</h2>

                        <div className="centered">
                          {" "}
                          <i className="fas fa-plus"></i>{" "}
                        </div>
                      </div>
                    }
                    containerClass="transparent box stretch"
                    open={
                      <Box flexDirection="column" display="flex">
                        <Box p={2}>
                          <h3>Billing Addresses:</h3>
                        </Box>

                        <Box p={1} flexDirection="column" display="flex" justifyContent="space-around">
                          <h6>Billing Filter (use Street 1 + '@' + Postal Code):</h6>
                          <TextBox
                            onChange={(event) => {
                              const { value } = event.target;
                              this.getBillingAddresses(0,10,[value])
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>

                        <Box p={2}>
                          <TableControlled
                            columns={this.state.billingAddressesColumns}
                            data={this.state.allBillingAddresses}
                            fetchData={(pageIndex, pageSize, filters) => {
                              this.getBillingAddresses(pageIndex, pageSize, filters)
                            }}
                            pageSize={this.state.billingAddressesPageSize}
                            pageCount={this.state.billingAddressesPageCount}
                            filters={[""]}
                            loading={this.state.loadingBillingAddressesTable}
                            getRowProps={(row) => ({
                              className: "clickable",
                              onClick: () => {
                                this.selectBillingAddress(row.index)
                              },
                            })}
                          />
                        </Box>

                        <Box p={2}>
                          <SubmitButton
                            text="Add New Billing Address"
                            onClick={() => {
                              this.addNewBillingAddress()
                            }}
                          />
                        </Box>

                      </Box>
                    }
                  />
                </Box>

                <PopUp
                  openStateVariable={this.state.confirmCustomerDisablePopUp}
                  onCloseFunction={() => {this.setInputValue("confirmCustomerDisablePopUp",false)}}
                  largeScreen={this.state.largeScreen}
                  title="Are you sure you want to disable this customer?"
                  dialogContent={
                    <Box justifyContent="space-between" display="flex" flexDirection="column">
                      <Box p={2}>
                        <Tooltip disableFocusListener title="YES">
                          <CheckCircleIcon fontSize="large" onClick={() =>{
                            this.disableSelectedCustomer()
                            this.setInputValue("confirmCustomerDisablePopUp",false)
                          }}/>
                        </Tooltip>
                      </Box>
                      <Box p={2}>
                        <Tooltip disableFocusListener title="NO">
                          <CancelIcon fontSize="large" onClick={() => {
                            this.setInputValue("confirmCustomerDisablePopUp",false)
                          }}/>
                        </Tooltip>
                      </Box>
                    </Box>
                  }
                />

                <PopUp
                  openStateVariable={this.state.replaceMSAPopUp}
                  onCloseFunction={() => {this.setInputValue("replaceMSAPopUp",false)}}
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    <Box justifyContent="space-between" display="flex" flexDirection="column">
                      <Box p={2}>
                        <label htmlFor="formFile1" className="form-label">
                          Select & upload an MSA (PDF only) to replace the selected MSA:
                        </label>
                        <input
                          className="form-control"
                          type="file"
                          id="formFile1"
                          accept="application/pdf"
                          onChange={(event) =>
                            this._isMounted && this.setState(
                              {
                                PDFToUpload: event.target.files[0],
                              }
                            )
                          }
                        />
                      </Box>
                      <Box p={2}>  
                        <SubmitButton
                          text="Replace MSA"
                          onClick={() => {
                            this.submitNewMSA()
                            this.removeMSAFromCustomer(this.state.MSAidToReplace)
                          }}
                        />
                      </Box>
                      <Box p={2}>
                        <SubmitButton
                            text = "Close"
                            onClick={() => this.setInputValue("replaceMSAPopUp",false)}
                        />
                      </Box>
                    </Box>
                  }
                />

                <PopUp
                  openStateVariable={this.state.showSelectedCustomerDetails}
                  onCloseFunction={()=>{
                    this.setInputValue('showSelectedCustomerDetails', false)
                  }}
                  title={this.state.selectedCustomerIndex===-1?"New Customer Details":"Selected Customer Details"}
                  largeScreen={this.state.largeScreen}
                  dialogContent={
                    <Box display="flex" flexDirection="column" justifyContent="space-around">

                      <Box p={2} display="flex" flexDirection="row" justifyContent="space-around">

                        <Box p={1}>
                          <TextBox
                            required
                            label="Name"
                            type="text"
                            value={this.state.selectedCustomerName?this.state.selectedCustomerName:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedCustomerName", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        
                        <Box p={1}>
                          <TextBox
                            label="Customer Order Prefixes (for multiple, use a comma separated list, e.g., 'SUPP-, SUPP2-')"
                            type="text"
                            value={this.state.selectedCustomerPrefix?this.state.selectedCustomerPrefix:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedCustomerPrefix", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        
                        <Box p={1}>
                          <TextBox
                            label="Tax Number"
                            type="text"
                            value={this.state.selectedCustomerTaxNumber?this.state.selectedCustomerTaxNumber:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedCustomerTaxNumber", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>

                      </Box>

                      <Box p={2} display="flex" flexDirection="row" justifyContent="space-around">
                        
                        <Box p={1}>
                          <TextBox
                            required
                            label="Primary Contact First Name"
                            type="text"
                            value={this.state.selectedCustomerPrimaryContactFirstName?this.state.selectedCustomerPrimaryContactFirstName:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedCustomerPrimaryContactFirstName", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        
                        <Box p={1}>
                          <TextBox
                            required
                            label="Primary Contact Last Name"
                            type="text"
                            value={this.state.selectedCustomerPrimaryContactLastName?this.state.selectedCustomerPrimaryContactLastName:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedCustomerPrimaryContactLastName", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        
                        <Box p={1}>
                          <TextBox
                            required
                            label="Primary Contact Phone Number"
                            type="text"
                            value={this.state.selectedCustomerPrimaryContactPhoneNumber?this.state.selectedCustomerPrimaryContactPhoneNumber:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedCustomerPrimaryContactPhoneNumber", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        
                        <Box p={1}>
                          <TextBox
                            required
                            label="Primary Contact Email Address"
                            type="text"
                            value={this.state.selectedCustomerPrimaryContactEmailAddress?this.state.selectedCustomerPrimaryContactEmailAddress:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedCustomerPrimaryContactEmailAddress", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>

                      </Box>

                      <Box p={2} display="flex" flexDirection="row" justifyContent="space-around">

                        <Box p={1} flexDirection="column" display="flex" width="75%">
                          <h6>Customer Type:</h6>
                          <DropdownList
                            filter
                            data={this.state.customerTypes}
                            value={this.state.selectedCustomerTypeName}
                            onChange={(val) => this.setInputValue("selectedCustomerTypeName", val)}
                          />
                        </Box>

                        <Box p={1} flexDirection="column" display="flex" width="75%">
                          <h6>Billing Addresses (at least one required):</h6>
                          <Multiselect
                            busySpinner={<span className="fas fa-sync fa-spin" />}
                            filter
                            data={this.state.allBillingAddresses.map(address => address.street1+'@'+address.postalCode)}
                            defaultValue={this.state.selectedCustomerBillingAddresses}
                            onSearch={(val) => this.getBillingAddresses(0,10,[val])}
                            onChange={(val) =>
                              this.setState({
                                selectedCustomerBillingAddresses: val,
                              })
                            }
                          />
                        </Box>

                        <Box p={1} flexDirection="column" display="flex" width="75%">
                          <h6>Shipping Addresses (at least one required):</h6>
                          <Multiselect
                            busySpinner={<span className="fas fa-sync fa-spin" />}
                            filter
                            data={this.state.allShippingAddresses.map(address => address.street1+'@'+address.postalCode)}
                            defaultValue={this.state.selectedCustomerShippingAddresses}
                            onSearch={(val) => this.getShippingAddresses(0,10,[val])}
                            onChange={(val) =>
                              this.setState({
                                selectedCustomerShippingAddresses: val,
                              })
                            }
                          />
                        </Box>
                        
                      </Box>
                      
                      <SubmitButton
                        text="Save Customer Details"
                        onClick={() => {
                          this.saveCustomerDetails()
                        }}
                      />

                      {this.state.selectedCustomerIndex===-1?<></>
                      :<Box p={2}>

                        <h6>Master Service Agreements for {this.state.selectedCustomerName}:</h6>
                        
                        <Table
                          deleteFunction={this.deleteMSA}
                          replaceFunction={this.replaceMSA}
                          columns={this.state.msaColumns}
                          data={this.state.customersList[this.state.selectedCustomerIndex]?this.state.customersList[this.state.selectedCustomerIndex].msas:[]}
                          getRowProps={(row) => ({
                            className: "clickable",
                            onClick: () => {},
                          })}
                        />
                        <br/>
                        <h6>Add New Master Service Agreement for {this.state.selectedCustomerName}:</h6>
                        <div className="mb-3">
                          <label htmlFor="formFile" className="form-label">
                            Select & upload an MSA (PDF only) to add for this customer:
                          </label>
                          <input
                            className="form-control"
                            type="file"
                            id="formFile"
                            accept="application/pdf"
                            onChange={(event) =>
                              this._isMounted && this.setState(
                                {
                                  PDFToUpload: event.target.files[0],
                                }
                              )
                            }
                          />
                        </div>
                        <SubmitButton
                          text="Save MSA"
                          onClick={() => {
                            this.submitNewMSA()
                          }}
                        />

                      </Box>}

                      <SubmitButton
                          text = "Close"
                          onClick={() => this.closeCustomerDetails()}
                      />
                    </Box>
                  }
                />

                <PopUp
                  openStateVariable={this.state.addressDetailsPopUp}
                  onCloseFunction={() => {this.closeAddress()}}
                  largeScreen={this.state.largeScreen}
                  title={(this.state.newShippingAddress === true || this.state.newBillingAddress === true)?"Enter New Address Details":"Edit Selected Address Details"}
                  dialogContent={
                    <Box justifyContent="space-around" display="flex" flexDirection="column">

                      <Box p={2} justifyContent="space-around" display="flex" flexDirection="row" flexWrap="wrap">
                        <Box p={2}>
                          <TextBox
                            label="Suite"
                            type="text"
                            value={this.state.editAddressSuite}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressSuite", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            required
                            label="Street 1"
                            type="text"
                            value={this.state.editAddressStreet1}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressStreet1", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Street 2"
                            type="text"
                            value={this.state.editAddressStreet2}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressStreet2", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            required
                            label="City"
                            type="text"
                            value={this.state.editAddressCity}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressCity", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            required
                            label="State / Province"
                            type="text"
                            value={this.state.editAddressStateProvince}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressStateProvince", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            required
                            label="Country"
                            type="text"
                            value={this.state.editAddressCountry}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressCountry", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            required
                            label="Postal / ZIP Code"
                            type="text"
                            value={this.state.editAddressPostalCode}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressPostalCode", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="First Name"
                            type="text"
                            value={this.state.editAddressFirstName}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressFirstName", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Last Name"
                            type="text"
                            value={this.state.editAddressLastName}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressLastName", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Phone Number"
                            type="text"
                            value={this.state.editAddressPhoneNumber}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressPhoneNumber", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Email Address"
                            type="text"
                            value={this.state.editAddressEmailAddress}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("editAddressEmailAddress", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                      </Box>

                      <Box p={2} justifyContent="space-around" display="flex" flexDirection="row" flexWrap="wrap">
                        <Box p={2}>  
                          <SubmitButton
                            text="Save Address"
                            onClick={() => {
                              if (this.state.newBillingAddress === true || this.state.newShippingAddress === true){
                                this.saveNewAddress()
                              } else {
                                this.saveAddressUpdates()
                              }
                              this.closeAddress()
                            }}
                          />
                        </Box>
                        <Box p={2}>
                          <SubmitButton
                              text = "Close"
                              onClick={() => this.closeAddress()}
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

export default Customers