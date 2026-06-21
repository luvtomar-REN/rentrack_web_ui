import React from "react";
import { Tab, Tabs, TabList, TabPanel } from "react-tabs";
import "./react-tabs.css";
import { DropdownList } from "react-widgets";
import InputField from "../reusableComponents/InputField";
import SubmitButton from "../reusableComponents/SubmitButton";
import Table from "../reusableComponents/ReactTable";
import { alertService } from "../common/alert.service";
import {
  Checkbox,
  Box,
  TextField,
  DialogContent,
  DialogTitle,
  Dialog,
  Button,
  FormControlLabel,
  Grid,
  withTheme,
} from "@material-ui/core";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import PopUp from "../reusableComponents/PopUp";
import Tooltip from "@material-ui/core/Tooltip";
import TextBox from "../reusableComponents/TextBox";
import { withStyles } from "@material-ui/core/styles";
import { red } from "@material-ui/core/colors";
import TableControlled from "../reusableComponents/TableControlled";
import { emailValidate, phoneValidate } from "../common/inputValidationHelpers";
import {
  createAndDownloadWorkbook,
  readFileReturnHTML,
  readFileReturnJSON,
} from "../common/excel";
import { timeout } from "rxjs/operators";
import CircularProgressWithLabel from "../reusableComponents/CircularProgressWithLabel";

class Vendors extends React.Component {
  constructor(props) {
    super(props);
    this._isMounted = false;
    this.state = {
      loadedDetails: false,
      //All Vendors tab
      vendors: [],
      filteredVendors: [],
      nameFilter: "",
      vendorTypeFilter:"",
      vendorColumns: [
        { Header: "Company Name", accessor: "name" },
        { Header: "Vendor Type", accessor: "vendor_type.name" },
        { Header: "Details", accessor: "details" },
        { Header: "", accessor: "delete" },
      ],
      vendorDetailsColumns: [
        { Header: "Name", accessor: "contact.name" },
        { Header: "Email", accessor: "contact.email" },
        { Header: "Phone", accessor: "contact.phone" },
        { Header: "Address", accessor: "contact.address.name" },
        { Header: "", accessor: "delete" },
      ],

      //Setup State Variables
      largeScreen: true,
      vendorName: "",
      contactName: "",
      contactEmail: "",
      contactNumber: "",
      addresses: [],
      vendorTypes: [],
      allSKUs:[],
      allCurrencies:[],
      subCoVendors:[],
      priceSKU:"",
      priceCurrencyType:"",
      priceShippingValue:"",
      priceHardwareRevision:"",
      priceSoftwareRevision:"",
      priceValue:"",
      priceTAT:0,
      priceCalendarDays: false,
      priceIncludesHolidays: false,
      address: "",
      vendorType: "",
      tabIndex: 0,
      editVendorOpen: false,
      vendorDetailsOpen: false,
      editVendorContactOpen: false,
      openVendorSKUPopup: false,
      newVendorContactOpen: false,
      newVendorContactName: "",
      newVendorContactEmail: "",
      newVendorContactNumber: "",
      newVendorContactAddress: "",
      newVendorContactStatus: false,
      selectedVendorIndex: -1,
      selectedVendorContactIndex: -1,
      selectedVendorContactName: "",
      selectedVendorContactEmail: "",
      selectedVendorContactNumber: "",
      selectedVendorContactAddress: "",
      selectedVendorContactStatus: false,
      selectedVendorAddress: "",
      selectedVendorDefaultShippingCost:"",
      selectedVendorName: "",
      selectedVendorType: "",
      selectedVendorPrimaryContactName: "",
      selectedVendorContacts: [],
      deleteVendorConfirmationVisible: false,
      deleteVendorContactConfirmationVisible: false,
      removeVendorContactAsPrimaryConfirmationVisible: false,
      makeVendorContactAsPrimaryConfirmationVisible: false,
      showAddAddressButton: false,
      showAddAddressPopUp: false,
      showAddVendorTypeButton: false,
      showAddVendorTypePopUp: false,
      newAddressLine1: "",
      newAddressLine2: "",
      newAddressSuite: "",
      newAddressCity: "",
      newAddressStateProvince: "",
      newAddressPostal: "",
      newAddressCountry: "",
      newVendorType: "",

      //SubCo Vendor Pricing state variables
      subCoPricingColumns:[
        { Header: "SKU", accessor: "sku" },
        { Header: "Price", accessor: "price" },
        { Header: "Currency", accessor: "currencyName" },
      ],

      //vendor price sheet upload state variables
      vendorPricesUploadingInProgress: false,
      vendorPricesUploadMessage: "",
      vendorPricesSubmissionSuccessOpen: false,
      vendorPricesLoadingProgressValue: 0,
      vendorPricesLoadingCurrentIndex: 0,
      disableContinueVendorPricesScan: false,
      vendorPricesFromSheet: [],
      vendorPricesOkay: true,
      vendorPricesList: [],
      disabledSheetUpload: false,
      vendorSheetToUpload: undefined,
      duplicateRowPopUp: false,
      vendorPricesToRemove:[],
    };
    this.handleInputChange = this.handleInputChange.bind(this);
    this.deleteVendorConfirmation = this.deleteVendorConfirmation.bind(this);
    this.showVendorDetails = this.showVendorDetails.bind(this);
    this.deleteVendorContactConfirmation = this.deleteVendorContactConfirmation.bind(
      this
    );
    this.handleAddressCreate = this.handleAddressCreate.bind(this);
    this.handleVendorTypeCreate = this.handleVendorTypeCreate.bind(this);
  }

  handleAddressCreate() {
    this.setState({
      showAddAddressButton: true,
    });
  }

  handleVendorTypeCreate() {
    this.setState({
      showAddVendorTypeButton: true,
    });
  }

  updateDimensions() {
    if (window.innerWidth > 960) {
      this.setState({ largeScreen: true });
    } else {
      this.setState({ largeScreen: false });
    }
  }

  async componentWillUnmount() {
    window.removeEventListener("resize", this.updateDimensions.bind(this));
  }

  async componentDidMount() {
    this.updateDimensions();
    window.addEventListener("resize", this.updateDimensions.bind(this));
    await this.getVendors(0, 10, ["", ""]);
    await this.getVendorAddresses();
    await this.getVendorTypes();
    await this.getSKUsOnly(0, 21404, ["", ""]);
    await this.getCurrencies();
    await this.getSubCoVendors();
    this.setState({ loadedDetails: true });
  }

  handleInputChange(event) {
    const target = event.target;
    const value = target.type === "checkbox" ? target.checked : target.value;
    const name = target.name;

    this.setState(
      {
        [name]: value,
      },
      () => {}
    );
  }

  applyFilter() {
    this.getVendors(0, this.state.vendorsPageSize, [this.state.nameFilter, this.state.vendorTypeFilter]);
  }

  setInputValue(property, val) {
    this.setState(
      {
        [property]: val,
      },
      () => {
        if (property === "nameFilter") {
          this.applyFilter();
        }
        if (property === "vendorTypeFilter") {
          this.applyFilter();
        }
      }
    );
  }

  async getVendors(pageIndex, pageSize, filters) {
    this.setState({ loadingVendorsTable: true, vendorsPageSize: pageSize });
    try {
      let res = await fetch("/getVendors", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pageIndex: pageIndex,
          pageSize: pageSize,
          nameFilter: filters[0].replace("'","''"),
          vendorTypeFilter: filters[1],
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          filteredVendors: result.vendors,
          vendorsPageCount: Math.ceil(result.total / pageSize),
        });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setState({ loadingVendorsTable: false });
  }

  async getSubCoVendors() {
    try {
      let res = await fetch("/getSubCoVendors", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result.subCoVendors && result.success === true) {
        this._isMounted && this.setState({ subCoVendors: result.subCoVendors });
      } else if (result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getVendorTypes() {
    try {
      let res = await fetch("/getVendorTypes", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({ vendorTypes: result.vendorTypes });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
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
        let resultSKUList = []
        result.skus.forEach(element => {
          resultSKUList.push(element)
        });
        this.setInputValue("allSKUs",resultSKUList)
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getVendorAddresses() {
    try {
      let res = await fetch("/getAddresses", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        let allAddresses = [];
        result.addresses.forEach((element) => {
          allAddresses.push(element.name);
        });
        this.setState({ addresses: allAddresses });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  
  async getCurrencies() {
    try {
      let res = await fetch("/getCurrencies", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        let resultCurrenciesList = []
        result.currencies.forEach(element => {
          if (!element.name.includes('EUR')){
            resultCurrenciesList.push(element.name);
          }
        });
        this.setInputValue("allCurrencies",resultCurrenciesList)
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async addVendor() {
    if (
      !this.state.contactName ||
      this.state.contactName === "" ||
      !this.state.vendorName ||
      this.state.vendorName === "" ||
      !this.state.contactEmail ||
      this.state.contactEmail === "" ||
      !emailValidate(this.state.contactEmail) ||
      !this.state.contactNumber ||
      this.state.contactNumber === "" ||
      !phoneValidate(this.state.contactNumber) ||
      !this.state.address ||
      this.state.address === "" ||
      !this.state.vendorType ||
      this.state.vendorType === ""
    ) {
      alertService.error(
        "Please ensure you have filled in all the details and try again."
      );
      return;
    }

    let changesOkay = true;
    if (!phoneValidate(this.state.contactNumber)) {
      alertService.error(
        "Please ensure the phone number is in the following format: +X XXX-XXX-XXXX"
      );
      changesOkay = false;
    }

    if (!emailValidate(this.state.contactEmail)) {
      alertService.error("Please ensure the email address format is correct");
      changesOkay = false;
    }
    if (changesOkay === false) {
      return;
    }
    this.setState({
      buttonDisabled: true,
    });

    try {
      let res = await fetch("/addVendor", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vendorName: this.state.vendorName.replace("'","''"),
          contactName: this.state.contactName,
          contactEmail: this.state.contactEmail,
          contactNumber: this.state.contactNumber,
          address: this.state.address,
          vendorType: this.state.vendorType,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        window.location.reload(false);
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  removeVendorContactAsPrimaryConfirmation() {
    this.setState({
      removeVendorContactAsPrimaryConfirmationVisible: true,
    });
  }

  makeVendorContactAsPrimaryConfirmation() {
    this.setState({
      makeVendorContactAsPrimaryConfirmationVisible: true,
    });
  }

  deleteVendorConfirmation(index) {
    this.setState({
      deleteVendorConfirmationVisible: true,
      selectedVendorIndex: index,
    });
  }

  deleteVendorContactConfirmation(index) {
    this.setState({
      deleteVendorContactConfirmationVisible: true,
      selectedVendorContactIndex: index,
    });
  }

  showVendorDetails(index) {
    let primaryContact;
    if (this.state.filteredVendors[index].contacts){
      this.state.filteredVendors[index].contacts.forEach((item) => {
        if (item.contact.isprimarycontact) {
          primaryContact = item.contact.name;
        }
      });
      let pCs = this.state.filteredVendors[index].contacts;
      if (!pCs[0].contact.name.includes("(Primary)")) {
        pCs[0].contact.name = pCs[0].contact.name + " (Primary)";
      }
      this.setState({
        selectedVendorContacts: pCs,
      });

    }
    this.setState({
      tabIndex: 2,
      selectedVendorIndex: index,
      selectedVendorAddress: this.state.filteredVendors[index].address
        ? this.state.filteredVendors[index].address.name
        : "1200 Lakeside Parkway #3 Flower Mound TX US 75028",
      selectedVendorDefaultShippingCost: this.state.filteredVendors[index].defaultShippingCost,
      selectedVendorName: this.state.filteredVendors[index].name
        ? this.state.filteredVendors[index].name
        : "",
      selectedVendorPrimaryContactName: primaryContact?primaryContact:"",
      selectedVendorType: this.state.filteredVendors[index].vendor_type
        ? this.state.filteredVendors[index].vendor_type.name
        : "",
      vendorDetailsOpen: true,
    });
  }

  async deleteVendor() {
    try {
      let res = await fetch("/deleteVendor", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vendorID: this.state.filteredVendors[this.state.selectedVendorIndex]
            .id,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
        alertService.success("Successfully deleted the selected vendor.");
        this.getVendors();
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async deleteVendorContact() {
    try {
      let res = await fetch("/deleteVendorContact", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vendorID: this.state.filteredVendors[this.state.selectedVendorIndex]
            .id,
          vendorContactName: this.state.filteredVendors[
            this.state.selectedVendorIndex
          ].contacts[this.state.selectedVendorContactIndex].contact.name,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
        alertService.success(
          "Successfully deleted the selected vendor contact. The page will refresh in a few seconds..."
        );
        setTimeout(() => {
          window.location.reload(true);
        }, 3000);
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async removeVendorContactAsPrimary() {
    try {
      let res = await fetch("/removeVendorContactAsPrimary", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vendorID: this.state.filteredVendors[this.state.selectedVendorIndex]
            .id,
          contactName: this.state.filteredVendors[
            this.state.selectedVendorIndex
          ].contacts[this.state.selectedVendorContactIndex].contact.name,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
        alertService.success(
          "Successfully removed the selected vendor contact as the primary contact. The page will refresh shortly..."
        );
        setTimeout(() => window.location.reload(), 2000);
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async makeVendorContactAsPrimary() {
    try {
      let res = await fetch("/makeVendorContactAsPrimary", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vendorID: this.state.filteredVendors[this.state.selectedVendorIndex]
            .id,
          contactName: this.state.filteredVendors[
            this.state.selectedVendorIndex
          ].contacts[this.state.selectedVendorContactIndex].contact.name,
          currentPrimaryContactName: this.state
            .selectedVendorPrimaryContactName,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
        alertService.success(
          "Successfully assigned the selected vendor contact as the primary contact. The page will refresh shortly..."
        );
        setTimeout(() => window.location.reload(), 2000);
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async submitChangesToVendorContact() {
    var phoneRegex = /^\+{1}([0-9]{1})\)?[ ]{1}([0-9]{3})[-]{1}([0-9]{3})[-]{1}([0-9]{4})$/;
    let changesOkay = true;
    if (!phoneRegex.test(this.state.selectedVendorContactNumber)) {
      alertService.error(
        "Please ensure the phone number is in the following format: +X XXX-XXX-XXXX"
      );
      changesOkay = false;
    }
    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.state.selectedVendorContactEmail)) {
      alertService.error("Please ensure the email address format is correct ");
      changesOkay = false;
    }

    if (changesOkay === true) {
      try {
        let res = await fetch("/submitChangesToVendorContact", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            selectedVendorID: this.state.filteredVendors[
              this.state.selectedVendorIndex
            ].id,
            selectedVendorContactAddress: this.state
              .selectedVendorContactAddress,
            selectedVendorContactEmail: this.state.selectedVendorContactEmail,
            selectedVendorContactNumber: this.state.selectedVendorContactNumber,
            selectedVendorContactName: this.state.selectedVendorContactName,
          }),
        });

        let result = await res.json();
        if (result.success === true) {
          alertService.success(
            "Successfully submited the changes to the selected vendor contact. The page will refresh shortly..."
          );
          setTimeout(() => window.location.reload(), 2000);
        } else if (result && result.success === false) {
          alertService.error(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
  }

  async addContactToVendor() {
    let validData = true;
    if (
      !this.state.newVendorContactName ||
      this.state.newVendorContactName === ""
    ) {
      alertService.error("Please enter a name for the contact.");
      validData = false;
    }
    if (
      !this.state.newVendorContactEmail ||
      this.state.newVendorContactEmail === ""
    ) {
      alertService.error("Please enter a valid email for the contact.");
      validData = false;
    }
    if (
      !this.state.newVendorContactNumber ||
      this.state.newVendorContactNumber === ""
    ) {
      alertService.error("Please enter a valid number for the contact.");
      validData = false;
    }
    if (
      !this.state.newVendorContactAddress ||
      this.state.newVendorContactAddress === ""
    ) {
      alertService.error("Please select an address for the contact.");
      validData = false;
    }
    var phoneRegex = /^\+{1}([0-9]{1})\)?[ ]{1}([0-9]{3})[-]{1}([0-9]{3})[-]{1}([0-9]{4})$/;
    if (!phoneRegex.test(this.state.newVendorContactNumber)) {
      alertService.error(
        "Please ensure the phone number is in the following format: +X XXX-XXX-XXXX."
      );
      validData = false;
    }
    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.state.newVendorContactEmail)) {
      alertService.error("Please ensure the email address format is correc. ");
      validData = false;
    }

    if (validData === true) {
      try {
        let res = await fetch("/addContactToVendor", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            selectedVendorID: this.state.filteredVendors[
              this.state.selectedVendorIndex
            ].id,
            newVendorContactName: this.state.newVendorContactName,
            newVendorContactEmail: this.state.newVendorContactEmail,
            newVendorContactNumber: this.state.newVendorContactNumber,
            newVendorContactAddress: this.state.newVendorContactAddress,
            newVendorContactStatus: this.state.newVendorContactStatus,
          }),
        });

        let result = await res.json();
        if (result.success === true) {
          alertService.success(
            "Successfully submited the new contact for the selected vendor contact. The page will refresh shortly..."
          );
          setTimeout(() => window.location.reload(), 2000);
        } else if (result && result.success === false) {
          alertService.error(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
  }

  async submitNewAddress() {
    let inputOkay = true;
    if (this.state.newAddressLine1 === "") {
      alertService.error("Please enter Address Line 1.");
      inputOkay = false;
    }
    if (this.state.newAddressCity === "") {
      alertService.error("Please enter the City.");
      inputOkay = false;
    }
    if (this.state.newAddressStateProvince === "") {
      alertService.error("Please enter the State or Province.");
      inputOkay = false;
    }
    if (this.state.newAddressPostal === "") {
      alertService.error("Please enter the Postal or ZIP Code.");
      inputOkay = false;
    }
    if (this.state.newAddressCountry === "") {
      alertService.error("Please enter the Country.");
      inputOkay = false;
    }

    if (inputOkay === true) {
      try {
        let res = await fetch("/submitNewAddress", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            address1: this.state.newAddressLine1,
            address2: this.state.newAddressLine2,
            suite: this.state.newAddressSuite.replace("'","''"),
            city: this.state.newAddressCity,
            stateProvince: this.state.newAddressStateProvince,
            postal: this.state.newAddressPostal,
            country: this.state.newAddressCountry,
            vendorName: this.state.vendorName.replace("'","''"),
          }),
        });

        let result = await res.json();
        if (result.success === true) {
          alertService.success(
            "Successfully submited the new address. The page will refresh shortly..."
          );
          setTimeout(() => window.location.reload(), 2000);
        } else if (result && result.success === false) {
          alertService.error(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
  }

  async submitNewVendorType() {
    let inputOkay = true;
    if (this.state.newVendorType === "") {
      alertService.error("Please select a vendor type name.");
      inputOkay = false;
    }

    if (inputOkay === true) {
      try {
        let res = await fetch("/submitNewVendorType", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            vendorType: this.state.newVendorType,
          }),
        });

        let result = await res.json();
        if (result.success === true) {
          alertService.success(
            "Successfully submited the new vendor type. The page will refresh shortly..."
          );
          setTimeout(() => window.location.reload(), 2000);
        } else if (result && result.success === false) {
          alertService.error(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
  }

  async submitVendorChanges() {
    let inputOkay = true;
    if (
      this.state.selectedVendorType === "" ||
      !this.state.selectedVendorType
    ) {
      alertService.error("Please select a vendor type name.");
      inputOkay = false;
    }

    if (this.state.selectedVendorDefaultShippingCost === "" || !this.state.selectedVendorDefaultShippingCost){
      alertService.error("Please enter a default shipping cost.")
    }

    if (
      this.state.selectedVendorAddress === "" ||
      !this.state.selectedVendorAddress
    ) {
      alertService.error("Please select a vendor address.");
      inputOkay = false;
    }

    if (inputOkay === true) {
      try {
        let res = await fetch("/submitVendorChanges", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            defaultShippingCost: this.state.selectedVendorDefaultShippingCost,
            address: this.state.selectedVendorAddress,
            vendorType: this.state.selectedVendorType,
          }),
        });

        let result = await res.json();
        if (result.success === true) {
          alertService.success(
            "Successfully submited the vendor changes. The page will refresh shortly..."
          );
          setTimeout(() => window.location.reload(), 2000);
        } else if (result && result.success === false) {
          alertService.error(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
  }

  async HandleUploadVendorPricesSheet() {
    if (this.state.vendorSheetToUpload) {
      this.setInputValue("vendorPricesUploadingInProgress", true)
      this.setInputValue("vendorPricesUploadMessage", "LOADING")
      let vendorPricesFromSheet = await readFileReturnJSON(
        this.state.vendorSheetToUpload,
        "Vendor Price Rows"
      );
      if (vendorPricesFromSheet.length == 0) {
        alertService.error("The uploaded spreadsheet is either empty or not in the required format. Please download a sample spreadsheet to ensure your uploaded sheet is in the correct format.")
        this.setInputValue("vendorPricesUploadingInProgress",false)
      } else {
        this.setInputValue("vendorPricesOkay", true)
        this.setInputValue("vendorPricesFromSheet",vendorPricesFromSheet)
        this.vendorPricesSheetScanWorker({
          startingIndex: this.state.vendorPricesLoadingCurrentIndex,
          vendorPricesSheet: this.state.vendorPricesFromSheet,
          vendorPricesOkay: this.state.vendorPricesOkay,
          allSubCoVendors: this.state.subCoVendors.map(vendor => vendor.name),
          allSKUs: this.state.allSKUs.map(item => item.sku),
          vendorPricesLoadingProgressValue: this.state.vendorPricesLoadingProgressValue,
        })
      }
    } else {
      alertService.error("Please upload a valid vendor prices sheet first.")
    }
  }

  vendorPricesSheetScanWorker(postMessage){
    let scanVendorPricesUpload = `onmessage = (e) => {
      let vendorPricesOkay = e.data.vendorPricesOkay
      let vendorPricesFromSheet = e.data.vendorPricesSheet
      let unitsToAdd = vendorPricesFromSheet
      let length = vendorPricesFromSheet.length
      let allSubCoVendors = e.data.allSubCoVendors
      let allSKUs = e.data.allSKUs
      let startingIndex = e.data.startingIndex
      let progressValue = e.data.vendorPricesLoadingProgressValue
      let duplicateRowFirst = e.data.duplicateRowFirst
      let addedVendorPrices = []
      for (let i = startingIndex; i < vendorPricesFromSheet.length; i++){
        let VendorPrice = vendorPricesFromSheet[i]
        progressValue = i*100/length
        if (duplicateRowFirst){
          if (JSON.stringify(duplicateRowFirst) === JSON.stringify(VendorPrice)){
            continue
          }
        }

        if (!allSKUs.includes(VendorPrice['SKU'])){
            vendorPricesOkay = false;
            postMessage({missingUnit: VendorPrice, progressValue: progressValue, message: 'The SKU - ' + VendorPrice['SKU'] + ' is missing from the database.'})
            //break;
        }

        if (!VendorPrice['Job Type'] || VendorPrice['Job Type'] === ""){
            vendorPricesOkay = false;
            postMessage({rowToRemove: VendorPrice, message:'The Job Type at row index ' + i.toString() + ' cannot be empty.'})
        }


        if ((!VendorPrice['CLEI'] && VendorPrice['CLEI'] === "") || (!VendorPrice['SKU'] && VendorPrice['SKU'] === "")){
            vendorPricesOkay = false;
            postMessage({rowToRemove: VendorPrice, message:'Both SKU and CLEI at row index ' + i.toString() + ' cannot be empty.'})
        }


        if (VendorPrice['CLEI'] && VendorPrice['CLEI'] !== ""){
            var CLEIRegex = /^[a-zA-Z0-9]{10,}$/;
            if (!CLEIRegex.test(VendorPrice['CLEI'])) {
              vendorPricesOkay = false;
              postMessage({rowToRemove: VendorPrice, message:'The CLEI at row index ' + i.toString() + ' cannot must be of the proper format.'})
            }
        }

        if (VendorPrice['Price']==="" || !VendorPrice['Price']){
          vendorPricesOkay = false
          postMessage({rowToRemove: VendorPrice, message:'The price at row index ' + i.toString() + ' cannot be empty.'})
        }

        if (VendorPrice['SKU']==="" || !VendorPrice['SKU']){
          vendorPricesOkay = false
          postMessage({rowToRemove: VendorPrice, message:'The SKU at row index ' + i.toString() + ' cannot be empty.'})
        }

        addedVendorPrices.forEach(vendorPrice => {
          if (JSON.stringify(vendorPrice) === JSON.stringify(VendorPrice)){
            postMessage({vendorPriceDuplicate: VendorPrice, progressValue: progressValue})
          }
        })
        addedVendorPrices.push(VendorPrice)
        postMessage({progressValue: progressValue, currentIndex: i})
      }
      postMessage({unitsToAdd: unitsToAdd, vendorPricesOkay: vendorPricesOkay, progressValue: 100})
    }`
    this.setInputValue("vendorPricesUploadingInProgress", true)
    let blob = new Blob([scanVendorPricesUpload], { type: 'application/javascript' });
    let url = URL.createObjectURL(blob);
    let bSW = new Worker(url)
    this.setInputValue("vendorPricesSheetWorker", bSW)
    bSW.postMessage(postMessage)
    let unitsToAdd = this.state.vendorPricesFromSheet
    bSW.onmessage = (e) => {
      if (e.data.progressValue && e.data.currentIndex && !e.data.unitsToAdd){
        //update the progress bar only
        this.setInputValue("vendorPricesLoadingProgressValue", e.data.progressValue)
        this.setInputValue("vendorPricesLoadingCurrentIndex", e.data.currentIndex)
      } else if(e.data.rowToRemove) {
        let vendorPricesToRemove = this.state.vendorPricesToRemove
        vendorPricesToRemove.push(e.data.rowToRemove)
        this._isMounted && this.setState({vendorPricesToRemove: vendorPricesToRemove})
        this.setInputValue("vendorPricesLoadingProgressValue", e.data.progressValue)
        this.setInputValue("vendorPricesUploadingInProgress", false)
        this.state.vendorPricesSheetWorker.terminate()
        this.closeVendorSKUPopup()
        alertService.error(e.data.message)
      } else if (e.data.missingUnit) { // if a SKU from the vendor prices sheet doesn't exist in the products tables, add default details
        let vendorPricesToRemove = this.state.vendorPricesToRemove
        vendorPricesToRemove.push(e.data.missingUnit)
        this._isMounted && this.setState({vendorPricesToRemove: vendorPricesToRemove})
        this.setInputValue("vendorPricesLoadingProgressValue", e.data.progressValue)
        this.setInputValue("vendorPricesUploadingInProgress", false)
        this.state.vendorPricesSheetWorker.terminate()
        this.closeVendorSKUPopup()
        alertService.error(e.data.message)
      } else if (e.data.existingUnit){
        // if the vendor prices sheet scan runs into a SKU + Job Type pair that already exists in the contract being updated.
        this.setInputValue("vendorPricesLoadingProgressValue", e.data.progressValue)
        this.setInputValue("vendorPricesUploadingInProgress", false)
        this.setInputValue("existingUnit", e.data.existingUnit)
        this.setInputValue("existingUnitInContractPopUp",true)
        this.state.vendorPricesSheetWorker.terminate()
      } else if (e.data.vendorPriceDuplicate) {
        // if a duplicate vendor prices row is caught while scanning the sheet
        this.setInputValue("vendorPricesLoadingProgressValue", e.data.progressValue)
        this.setInputValue("vendorPricesUploadingInProgress", false)
        this.setInputValue("duplicateRow", e.data.vendorPriceDuplicate)
        this.setInputValue("duplicateRowPopUp",true)
        this.state.vendorPricesSheetWorker.terminate()
      } else if (e.data.progressValue && e.data.unitsToAdd && !e.data.currentIndex) {
        //when the upload is complete
        this.setInputValue("vendorPricesLoadingProgressValue", e.data.progressValue)
        if (Math.ceil(this.state.vendorPricesLoadingProgressValue) === 100){
          this.setInputValue("vendorPricesUploadingInProgress", false)
          unitsToAdd = e.data.unitsToAdd
          this.setInputValue("vendorPricesOkay", e.data.vendorPricesOkay)
          for (let i = 0; i < unitsToAdd.length; i++){
            for (let j = 0; j < this.state.vendorPricesToRemove.length; j ++){
              if (this.state.vendorPricesToRemove[j]['SKU'] === unitsToAdd[i]['SKU'] && 
              this.state.vendorPricesToRemove[j]['CLEI'] === unitsToAdd[i]['CLEI'] && 
              this.state.vendorPricesToRemove[j]['Currency Type'] === unitsToAdd[i]['Currency Type'] && 
              this.state.vendorPricesToRemove[j]['Hardware Revision'] === unitsToAdd[i]['Hardware Revision'] && 
              this.state.vendorPricesToRemove[j]['Job Type'] === unitsToAdd[i]['Job Type'] && 
              this.state.vendorPricesToRemove[j]['Price'] === '$'+parseFloat(unitsToAdd[i]['Price'].replace('$','')).toFixed(2).toString() && 
              this.state.vendorPricesToRemove[j]['Software Revision'] === unitsToAdd[i]['Software Revision'] && 
              this.state.vendorPricesToRemove[j]['TAT'] === unitsToAdd[i]['TAT'] && 
              this.state.vendorPricesToRemove[j]['Overnight Shipping Cost'] === unitsToAdd[i]['Overnight Shipping Cost']){
                unitsToAdd.splice(i,1)
                i--
                break
              }  
            }
          }

          this.setInputValue("vendorPricesList", unitsToAdd)
          this.setInputValue("disableContinueVendorPricesScan",true)
          this.setInputValue("vendorPricesLoadingProgressValue",0)
          alertService.success('Successfully scanned vendor prices sheet.')
          if (this.state.vendorPricesOkay){
            alertService.success('There were no issues with any rows in the spreadsheet.')
          }
        }
      }
    }
  }

  closeVendorSKUPopup(){
    this.setInputValue("priceSKU","")
    this.setInputValue("priceCurrencyType","")
    this.setInputValue("priceTAT",0)
    this.setInputValue("priceValue","")
    this.setInputValue("priceShippingValue","")
    this.setInputValue("priceHardwareRevision","")
    this.setInputValue("priceSoftwareRevision","")
    this.setInputValue("priceCalendarDays","")
    this.setInputValue("priceIncludesHolidays","")
    this.setInputValue("vendorPricesList",[])
    this.setInputValue("openVendorSKUPopup",false)
    this.setInputValue("disabledSheetUpload",false)
    this.setInputValue("disableContinueVendorPricesScan",false)
  }

  async downloadSampleSheet() {
    var sheetData = [
      [
        "CLEI",
        "SKU",
        "TAT",
        "Price",
        "Job Type",
        "Currency Type",
        "Hardware Revision",
        "Software Revision",
        "Overnight Shipping Cost",
      ],
    ];
    var sampleList = [
      {
        CLEI: "Unspecified",
        SKU: "542-0423",
        TAT: 21,
        Price: "$20.00",
        JobType: "SubCo",
        CurrencyType:"CAD",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        ShippingCost: "$40.00",
      },
      {
        CLEI: "Unspecified",
        SKU: "NTCF07NQ",
        TAT: 21,
        Price: "$30.00",
        JobType: "SubCo",
        CurrencyType:"CAD",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        ShippingCost: "$20.00",
      },
      {
        CLEI: "Unspecified",
        SKU: "R-UN375D",
        TAT: 21,
        Price: "$40.00",
        JobType: "SubCo",
        CurrencyType:"CAD",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        ShippingCost: "$30.00",
      },
    ];
    sampleList.forEach((prod) => {
      sheetData.push([
        prod.CLEI,
        prod.SKU,
        prod.TAT,
        prod.Price,
        prod.JobType,
        prod.CurrencyType,
        prod.HardwareRevision,
        prod.SoftwareRevision,
        prod.ShippingCost,
      ]);
    });

    var today = new Date();
    var jsonData = {
      workbook:
        "Sample Vendor Prices Spreadsheet " +
        today.getDate() +
        "-" +
        (today.getMonth() + 1) +
        "-" +
        today.getFullYear() +
        ".xlsx",
      sheets: [{ name: "Vendor Price Rows", data: sheetData }],
    };
    createAndDownloadWorkbook(jsonData);
  }

  async saveNewSubCoSKUs(){
    if (this.state.vendorPricesList.length === 0 && this.state.priceSKU !== "" && this.state.priceCurrencyType !== "" && this.state.priceValue !== "" && this.state.priceTAT !== ""){
      try {
        let res = await fetch("/submitSubCoSKU", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            vendorID: this.state.filteredVendors[this.state.selectedVendorIndex].id,
            sku: this.state.priceSKU.sku,
            tat: this.state.priceTAT,
            price: '$'+parseFloat(this.state.priceValue.replace('$','')).toFixed(2).toString(),
            currency: this.state.priceCurrencyType,
            hardwareRevision: this.state.priceHardwareRevision.replace("'","''"),
            softwareRevision: this.state.priceSoftwareRevision.replace("'","''"),
            overnightShippingCost: this.state.priceShippingValue,
            isCalendarDays: this.state.priceCalendarDays,
            includesHolidays: this.state.priceIncludesHolidays,
          }),
        });

        let result = await res.json();
        if (result.success === true) {
          alertService.success(
            "Successfully submitted the new SubCo price."
          );
          this.getVendors(0, this.state.vendorsPageSize, [this.state.nameFilter, this.state.vendorTypeFilter]);
          setTimeout(() => this.closeVendorSKUPopup(), 2000);
        } else if (result && result.success === false) {
          alertService.error(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
    if (this.state.vendorPricesList.length > 0){
      let successVar = true
      for (let i = 0; i < this.state.vendorPricesList.length; i++) {
        let price = this.state.vendorPricesList[i]
        try {
          let res = await fetch("/submitSubCoSKU", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              clei: price['CLEI'],
              sku: price['SKU'],
              tat: price['TAT'],
              price: '$'+parseFloat(price['Price'].replace('$','')).toFixed(2).toString(),
              currency: price['Currency Type'],
              hardwareRevision: price['Hardware Revision'].replace("'","''"),
              softwareRevision: price['Software Revision'].replace("'","''"),
              overnightShippingCost: price['Overnight Shipping Cost'],
              vendorID: this.state.filteredVendors[this.state.selectedVendorIndex].id,
            }),
          });
  
          let result = await res.json();
          if (result.success === true) {
            this.getVendors(0, this.state.vendorsPageSize, [this.state.nameFilter, this.state.vendorTypeFilter]);
            setTimeout(() => this.closeVendorSKUPopup(), 2000);
          } else if (result && result.success === false) {
            successVar = false
            alertService.error(result.msg);
          }
        } catch (e) {
          console.log(e);
          successVar = false
        }
      }
      if (successVar === true){
        alertService.success(
          "Successfully submitted the new SubCo prices."
        );
      }
    }
  }

  render() {
    const RedCheckBox = withStyles({
      root: {
        color: red[400],
        "&$checked": {
          color: red[400],
        },
      },
      checked: {},
    })((props) => <Checkbox color="primary" {...props} />);

    if (!this.state.loadedDetails) {
      return (
        <div className="app">
          <div className="container">Loading...</div>
        </div>
      );
    }
    return (
      <div className="app">
        <div className="container2">
          <Tabs
            className="stretch"
            selectedIndex={this.state.tabIndex}
            onSelect={(index) =>
              this.setState({
                tabIndex: index,
              })
            }
          >
            <TabList>
              <Tab>All Vendors</Tab>
              <Tab>Add Vendor</Tab>
              <Tab>Vendor Details</Tab>
              <Tab>Add Contact</Tab>
              <Tab>Edit Contact</Tab>
            </TabList>

            <TabPanel>
              <div className="transparent box stretch">
                <Box flexDirection="column" display="flex" width="100%">
                      
                  <Box p={2}>
                    <h3>Vendors List</h3>
                  </Box>

                  <Box justifyContent="space-between" display="flex" flexDirection="column" p={2}>

                    <h5>Filters:</h5>

                    <Box justifyContent="space-around" display="flex" flexDirection={this.state.largeScreen?"row":"column"}>                      

                      <Box p={2}>
                        <TextBox
                          type="text"
                          label="Company Name"
                          onKeyDown={(e) => {}}
                          value={
                            this.state.nameFilter ? this.state.nameFilter : ""
                          }
                          onChange={(event) => {
                            const { value } = event.target;
                            this.setInputValue("nameFilter", value);
                          }}
                        />
                      </Box>

                      <Box p={2} width={200}>
                        <span>Vendor Type:</span>
                        <DropdownList
                          filter
                          data={this.state.vendorTypes?this.state.vendorTypes:[]}
                          value={this.state.vendorTypeFilter}
                          onChange={(val) => {
                            this.setInputValue("vendorTypeFilter",val)
                          }}
                        />
                      </Box>                          

                      <Box p={2} width={200}>
                        <SubmitButton
                          text="Clear Filters"
                          onClick={() => {
                            this.setInputValue("nameFilter","")
                            this.setInputValue("vendorTypeFilter","")
                          }}
                        />
                      </Box>
                      
                    </Box>

                    <strong>***To edit the company name or type of a vendor, click on its row***</strong>
                    
                  </Box>

                  <Box p={2}>
                    <TableControlled
                      detailsFunction={this.showVendorDetails}
                      deleteFunction={this.deleteVendorConfirmation}
                      columns={this.state.vendorColumns}
                      data={this.state.filteredVendors?this.state.filteredVendors:[]}
                      getRowProps={(row) => ({
                        className: "clickable",
                        onClick: () => {
                          this.setState({
                            editVendorOpen: true,
                            selectedVendorIndex: row.index,
                            selectedVendorDefaultShippingCost: this.state.filteredVendors[row.index].defaultShippingCost,
                            selectedVendorAddress: this.state.filteredVendors[
                              row.index
                            ].address
                              ? this.state.filteredVendors[row.index].address.name
                              : "1200 Lakeside Parkway #3 Flower Mound TX US 75028",
                            selectedVendorName: this.state.filteredVendors[
                              row.index
                            ].name
                              ? this.state.filteredVendors[row.index].name
                              : "",
                            selectedVendorType: this.state.filteredVendors[
                              row.index
                            ].vendor_type
                              ? this.state.filteredVendors[row.index].vendor_type
                                  .name
                              : "",
                            selectedVendorContacts: this.state.filteredVendors[
                              row.index
                            ].contacts
                              ? this.state.filteredVendors[row.index].contacts
                              : [],
                          });
                        },
                      })}
                      fetchData={(pageIndex, pageSize, filters) =>
                        this.getVendors(pageIndex, pageSize, filters)
                      }
                      pageSize={this.state.vendorsPageSize}
                      pageCount={this.state.vendorsPageCount}
                      filters={[this.state.nameFilter,this.state.vendorTypeFilter]}
                      loading={this.state.loadingVendorsTable}
                    />
                  </Box>
                </Box>
              </div>

              <PopUp
                openStateVariable={this.state.editVendorOpen}
                onCloseFunction={() => {
                  this.setState({ editVendorOpen: false });
                }}
                title={
                  "You can edit and save the following details for the selected vendor (" +
                  this.state.selectedVendorName +
                  "):"
                }
                largeScreen={this.state.largeScreen}
                dialogContent={
                  <Box justifyContent="space-between" width="100%">
                    <strong>Address:</strong>
                    <DropdownList
                      filter
                      allowCreate="onFilter"
                      onCreate={() => this.handleAddressCreate()}
                      data={this.state.addresses}
                      value={this.state.selectedVendorAddress}
                      onChange={(val) =>
                        this.setInputValue("selectedVendorAddress", val)
                      }
                    />
                    <strong>Vendor Type:</strong>
                    <DropdownList
                      filter
                      allowCreate="onFilter"
                      onCreate={() => this.handleVendorTypeCreate()}
                      data={this.state.vendorTypes}
                      value={this.state.selectedVendorType}
                      onChange={(val) =>
                        this.setInputValue("selectedVendorType", val)
                      }
                    />

                    <Box p={2}>
                      <TextBox
                        required
                        label="Default Shipping Cost"
                        type="text"
                        value={this.state.selectedVendorDefaultShippingCost}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedVendorDefaultShippingCost", value);
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    
                    {this.state.showAddAddressButton ? (
                      <SubmitButton
                        onClick={() => {
                          this.setState({
                            showAddAddressPopUp: true,
                          });
                        }}
                        text="Add New Address"
                      />
                    ) : (
                      <></>
                    )}
                    {this.state.showAddVendorTypeButton ? (
                      <SubmitButton
                        onClick={() => {
                          this.setState({
                            showAddVendorTypePopUp: true,
                          });
                        }}
                        text="Add New Vendor Type"
                      />
                    ) : (
                      <></>
                    )}
                    <SubmitButton
                      text="Submit Vendor Changes"
                      onClick={() => this.submitVendorChanges()}
                    />
                    <SubmitButton
                      text="Close"
                      disabled={false}
                      onClick={() => {
                        this.setState({
                          editVendorOpen: false,
                          showAddAddressButton: false,
                          showAddVendorTypeButton: false,
                        });
                      }}
                    />
                  </Box>
                }
              />

              <PopUp
                openStateVariable={this.state.deleteVendorConfirmationVisible}
                onCloseFunction={() => {
                  this.setState({ deleteVendorConfirmationVisible: false });
                }}
                title="Are you sure you want to delete this vendor?"
                largeScreen={this.state.largeScreen}
                dialogContent={
                  <>
                    <Box p={2}>
                      <Tooltip disableFocusListener title="YES">
                        <CheckCircleIcon
                          fontSize="large"
                          onClick={() => {
                            this.setState({
                              deleteVendorConfirmationVisible: false,
                            });
                            this.deleteVendor();
                          }}
                        />
                      </Tooltip>
                    </Box>
                    <Box p={2}>
                      <Tooltip disableFocusListener title="NO">
                        <CancelIcon
                          fontSize="large"
                          onClick={() => {
                            this.setState({
                              deleteVendorConfirmationVisible: false,
                              selectedVendorIndex: -1,
                            });
                          }}
                        />
                      </Tooltip>
                    </Box>
                  </>
                }
              />
            </TabPanel>

            <TabPanel>
              <div className="transparent box wide center">
                <h1>New Vendor Details:</h1>
                <TextBox
                  required
                  type="text"
                  label="Company Name"
                  onKeyDown={(e) => {}}
                  value={this.state.vendorName}
                  onChange={(event) => {
                    const { value } = event.target;
                    this.setInputValue("vendorName", value);
                  }}
                />

                <TextBox
                  required
                  type="text"
                  label="Contact Name"
                  onKeyDown={(e) => {}}
                  value={this.state.contactName}
                  onChange={(event) => {
                    const { value } = event.target;
                    this.setInputValue("contactName", value);
                  }}
                />

                <TextBox
                  required
                  type="text"
                  label="Contact Email"
                  onKeyDown={(e) => {}}
                  value={this.state.contactEmail}
                  onChange={(event) => {
                    const { value } = event.target;
                    this.setInputValue("contactEmail", value);
                  }}
                />

                <TextBox
                  required
                  type="text"
                  label="Contact Number"
                  onKeyDown={(e) => {}}
                  value={this.state.contactNumber}
                  onChange={(event) => {
                    const { value } = event.target;
                    this.setInputValue("contactNumber", value);
                  }}
                />

                <strong>Address:</strong>
                <DropdownList
                  filter
                  allowCreate="onFilter"
                  onCreate={() => this.handleAddressCreate()}
                  data={this.state.addresses}
                  value={this.state.address}
                  onChange={(val) => this.setInputValue("address", val)}
                />
                <strong>Vendor Type:</strong>
                <DropdownList
                  filter
                  allowCreate="onFilter"
                  onCreate={() => this.handleVendorTypeCreate()}
                  data={this.state.vendorTypes}
                  value={this.state.vendorType}
                  onChange={(val) => this.setInputValue("vendorType", val)}
                />
                {this.state.showAddAddressButton ? (
                  <SubmitButton
                    onClick={() => {
                      this.setState({
                        showAddAddressPopUp: true,
                      });
                    }}
                    text="Add New Address"
                  />
                ) : (
                  <></>
                )}
                {this.state.showAddVendorTypeButton ? (
                  <SubmitButton
                    onClick={() => {
                      this.setState({
                        showAddVendorTypePopUp: true,
                      });
                    }}
                    text="Add New Vendor Type"
                  />
                ) : (
                  <></>
                )}

                <SubmitButton
                  text="Submit"
                  disabled={this.state.buttonDisabled}
                  onClick={() => {
                    this.addVendor();
                  }}
                />
                <SubmitButton
                  text="Close"
                  disabled={false}
                  onClick={() => {
                    this.setState({
                      tabIndex: 0,
                      showAddAddressButton: false,
                      showAddVendorTypeButton: false,
                    });
                  }}
                />
              </div>
            </TabPanel>

            <TabPanel>
              {this.state.vendorDetailsOpen ? (
                <Box display="flex" flexDirection="column">

                  <div className="box stretch">
                    <Box display="flex" flexDirection="column">    
                      <Box p={2}>
                        <h3>Vendor's Basic Details:</h3>
                      </Box>
                      <Box display="flex" flexDirection="row" justifyContent="space-around">
                        <Box p={2} display="flex" flexDirection="column">
                          <h5>Company Name: </h5>
                          {this.state.selectedVendorName}
                        </Box>
                        <Box p={2} display="flex" flexDirection="column">
                          <h5>Vendor Type: </h5>
                          {this.state.selectedVendorType}
                        </Box>
                        <Box p={2} display="flex" flexDirection="column">
                          <h5>Default Address: </h5>
                          {this.state.selectedVendorAddress}
                        </Box>
                        <Box p={2} display="flex" flexDirection="column">
                          <h5>Default Shipping Cost: </h5>
                          {this.state.selectedVendorDefaultShippingCost}
                        </Box>
                      </Box>
                      
                      <Box
                        justifyContent="space-between"
                        display="flex"
                        flexDirection="row"
                        p={2}
                      >
                        <Box display="flex" flexDirection="column">
                          <h3>Contacts:</h3>
                          <strong className="rowClickMessage">
                            ***Click on a row to edit the vendor contact
                            details***
                          </strong>
                        </Box>
                        <SubmitButton
                          text="Add A Contact"
                          onClick={() => {
                            this.setState({
                              newVendorContactOpen: true,
                              tabIndex: 3,
                            });
                          }}
                        />
                      </Box>

                      <Table
                        deleteFunction={this.deleteVendorContactConfirmation}
                        columns={this.state.vendorDetailsColumns}
                        data={this.state.selectedVendorContacts}
                        getRowProps={(row) => ({
                          className: "clickable",
                          onClick: () => {
                            this.setState({
                              tabIndex: 4,
                              selectedVendorContactIndex: row.index,
                              selectedVendorContactName: this.state
                                .selectedVendorContacts[row.index].contact.name,
                              selectedVendorContactStatus: this.state
                                .selectedVendorContacts[row.index].contact
                                .isprimarycontact,
                              selectedVendorContactEmail: this.state
                                .selectedVendorContacts[row.index].contact
                                .email,
                              selectedVendorContactNumber: this.state
                                .selectedVendorContacts[row.index].contact
                                .phone,
                              selectedVendorContactAddress: this.state
                                .selectedVendorContacts[row.index].contact
                                .address
                                ? this.state.selectedVendorContacts[row.index]
                                    .contact.address.name
                                : "1200 Lakeside Parkway #3 Flower Mound TX US 75028",
                              editVendorContactOpen: true,
                            });
                          },
                        })}
                      />
                    </Box>
                  </div>

                  {this.state.filteredVendors[this.state.selectedVendorIndex].vendor_type.name==="SubCo"?
                  <div className="box stretch">
                    <Box display="flex" flexDirection="column">  
                      <Box
                        justifyContent="space-between"
                        display="flex"
                        flexDirection="row"
                        p={2}
                      >  
                        <h3>SubCo Vendor Pricing:</h3>
                        <SubmitButton
                          text="Add A SKU"
                          onClick={() => {
                            this.setInputValue("openVendorSKUPopup", true)
                          }}
                        />
                      </Box>
                      <Table
                        columns={this.state.subCoPricingColumns}
                        data={this.state.filteredVendors[this.state.selectedVendorIndex].subCoPricing?this.state.filteredVendors[this.state.selectedVendorIndex].subCoPricing:[]}
                        getRowProps={(row) => ({
                          className: "clickable",
                          onClick: () => {},
                        })}
                      />
                    </Box>
                  </div>:
                  <></>}

                  
                  <SubmitButton
                    text="Close"
                    disabled={false}
                    onClick={() => {
                      this.setState({
                        vendorDetailsOpen: false,
                        tabIndex: 0,
                      });
                    }}
                  />
                </Box>
              ) : (
                <Box padding={2}>
                  <h4>
                    Please select a vendor via the "Details" column of the table
                    from the "All Vendors" tab
                  </h4>
                </Box>
              )}

              <PopUp
                openStateVariable={this.state.vendorPricesUploadingInProgress}
                disableDefaultPopupExit={true}
                onCloseFunction={()=>{this.setInputValue("vendorPricesUploadingInProgress",false)}}
                largeScreen={this.state.largeScreen}
                dialogContent={
                  <Box justifyContent="space-between" display="flex" flexDirection="row">
                      <Box>
                        <CircularProgressWithLabel color='secondary' size={160} value={this.state.vendorPricesLoadingProgressValue}/>
                      </Box>
                      <Box p={8}>
                        <SubmitButton
                          onClick={() => {
                            this.state.vendorPricesSheetWorker.terminate()
                            this.setInputValue("vendorPricesUploadingInProgress", false)
                            this.setInputValue('existingUnitInContractPopUp', false)
                            this.setInputValue("vendorPricesOkay",false)
                            this.setInputValue("vendorPricesLoadingProgressValue", 0)
                          }}
                          text="Cancel Upload"
                        />
                      </Box>
                  </Box>
                }
              />
              
              <PopUp
                openStateVariable={this.state.vendorPricesSubmissionSuccessOpen}
                onCloseFunction={()=>{this.setInputValue("vendorPricesSubmissionSuccessOpen",false)}}
                largeScreen={this.state.largeScreen}
                dialogContent={
                  <>
                    <Box p={2}>
                    <h4>Successfully submitted the new SubCo price list for this vendor.</h4>
                    </Box>
                    <Box p={2}>
                      <SubmitButton
                        text="OK"
                        onClick={() => {
                          this.setInputValue('vendorPricesSubmissionSuccessOpen', false)
                        }}
                      />
                    </Box>
                  </>
                }
              />
            
              <PopUp
                openStateVariable={this.state.duplicateRowPopUp}
                onCloseFunction={()=>{this.setInputValue('duplicateRowPopUp',false)}}
                largeScreen={this.state.largeScreen}
                dialogContent={
                  <Box display="flex" flexDirection="row">
                    <Box display="flex" flexDirection="column">
                      <Box p={2}>
                        <strong>The following row has a duplicate:</strong>
                      </Box>
                      <Box p={2}>
                        <span>SKU - {this.state.duplicateRow?this.state.duplicateRow['SKU']:""}, Job Type - {this.state.duplicateRow?this.state.duplicateRow['Job Type']:""}</span>
                      </Box>
                      <Box p={2}>
                        <strong>Do you want to ignore this row and continue with the rest or stop the scan process entirely?</strong>
                      </Box>
                    </Box>
                    <Box display="flex" flexDirection="column">
                      <Box p={2}>
                        <SubmitButton
                          text="Reject File Upload"
                          onClick={() => {
                            this.setInputValue('duplicateRowPopUp', false)
                            this.setInputValue('vendorPricesUploadingInProgress', false)
                            this.setInputValue("vendorPricesOkay",false)
                            this.setInputValue("vendorPricesLoadingProgressValue", 0)
                          }}
                        />
                      </Box>
                      <Box p={2}>
                        <SubmitButton
                          text="Accept First Row and Ignore All Duplicates"
                          onClick={() => {
                            this.setInputValue('duplicateRowPopUp', false)
                            this.setInputValue("vendorPricesUploadingInProgress", true)
                            let unitsToAdd = this.state.vendorPricesFromSheet
                            let unitIndex
                            for (let j = 0; j < unitsToAdd.length; j++){
                              if (JSON.stringify(unitsToAdd[j]) === JSON.stringify(this.state.duplicateRow)){
                                  unitIndex = j
                              }
                            }
                            if (unitIndex === -1){
                              unitIndex = 0
                            }
                            this.vendorPricesSheetScanWorker({
                              startingIndex: unitIndex,
                              vendorPricesSheet: unitsToAdd,
                              vendorPricesOkay: this.state.vendorPricesOkay,
                              allSubCoVendors: this.state.subCoVendors.map(vendor => vendor.name),
                              allSKUs: this.state.allSKUs.map((item) => {return item.sku}),
                              vendorPricesLoadingProgressValue: (unitIndex/unitsToAdd.length)*100,
                              duplicateRowFirst: this.state.duplicateRow,
                            })
                          }}
                        />
                      </Box>
                    </Box>
                  </Box>
                }
              />

              <PopUp
                openStateVariable={
                  this.state.openVendorSKUPopup
                }
                onCloseFunction={() => {
                  this.closeVendorSKUPopup()
                }}
                largeScreen={this.state.largeScreen}
                title="You can either manually enter a single SKU price with its details, or uplaod a spreadsheet of multiple SKU prices with their details"
                dialogContent={
                  <Box display="flex" flexDirection="column">
                    <Box p={2}>
                      <h5>New SKU price:</h5>
                    </Box>

                    <Box p={2} flexDirection={this.state.largeScreen?"row":"column"} display="flex" justifyContent="space-around" flexWrap="wrap">
                      <Box p={2} width={200}>
                        <span>SKU*:</span>
                        <DropdownList
                          filter
                          data={this.state.allSKUs.map((item) => {return item.sku})}
                          value={this.state.priceSKU.sku}
                          onChange={(val) => this.setInputValue("priceSKU", this.state.allSKUs[this.state.allSKUs.map((item) => {return item.sku}).indexOf(val)])}
                        />
                      </Box>
                      <Box p={2}>
                        <span>Currency Type*:</span>
                        <DropdownList
                          value={this.state.priceCurrencyType}
                          data={this.state.allCurrencies}
                          onChange={(val) => this.setInputValue("priceCurrencyType", val)}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          required
                          label="Price"
                          type="text"
                          value={this.state.priceValue}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("priceValue", '$'+parseFloat(value.replace('$','')).toFixed(2).toString());
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          required
                          label="Overnight Shipping Cost"
                          type="text"
                          value={this.state.priceShippingValue===""?this.state.selectedVendorDefaultShippingCost:this.state.priceShippingValue}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("priceShippingValue", value);
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          required
                          label="Hardware Revision"
                          type="text"
                          value={this.state.priceHardwareRevision}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("priceHardwareRevision", value);
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          required
                          label="Software Revision"
                          type="text"
                          value={this.state.priceSoftwareRevision}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("priceSoftwareRevision", value);
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          required
                          label="Turn Around Time"
                          type="number"
                          value={this.state.priceTAT}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("priceTAT", value);
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <FormControlLabel
                          disabled={false}
                          control={
                          <RedCheckBox
                            required
                            onChange={this.handleInputChange}
                            checked={this.state.priceCalendarDays}
                            name="priceCalendarDays"
                          />
                          }
                          label={"Are all calendar days considered (i.e., not just business days)?"}
                        />
                      </Box>
                      <Box p={2}>
                        <FormControlLabel
                          disabled={false}
                          control={
                          <RedCheckBox
                            required
                            onChange={this.handleInputChange}
                            checked={this.state.priceIncludesHolidays}
                            name="priceIncludesHolidays"
                          />
                          }
                          label={"Are all holidays considered?"}
                        />
                      </Box>
                    </Box>
                    
                    <Box p={2}>
                      <h5>Upload Spreadsheet of SKU Prices For This Vendor:</h5>
                    </Box>

                    <Box display="flex" flexDirection="row" justifyContent="center" flexWrap="wrap">
                      <div className="mb-3">
                        <label htmlFor="formFile" className="form-label">
                          Select & upload a vendor price sheet:
                        </label>
                        <input
                          className="form-control"
                          type="file"
                          id="formFile"
                          onChange={(event) =>{
                            this.setInputValue("vendorSheetToUpload", event.target.files[0])
                            this.setInputValue("vendorPricesLoadingProgressValue", 0)
                            this.setInputValue("vendorPricesLoadingCurrentIndex", 0)
                          }
                          }
                        />
                      </div>
                      <Box p={2}>
                        <SubmitButton
                          disabled={this.state.disableContinueVendorPricesScan}
                          text={this.state.vendorPricesLoadingProgressValue===0?"Scan Vendor Prices Spreadsheet":"Continue Scan of Uploaded File"}
                          onClick={() => {
                            this.HandleUploadVendorPricesSheet()
                          }}
                        />
                      </Box>
                      <Box p={2}>
                        <SubmitButton
                          text="Download Sample Vendor Prices Spreadsheet"
                          onClick={() => this.downloadSampleSheet()}
                        />
                      </Box>
                    </Box>

                    <Box p={1}>
                      <SubmitButton
                        disabled={this.state.disabledSheetUpload}
                        text="Save"
                        onClick={() => {
                          this.setInputValue("disabledSheetUpload",true)
                          this.saveNewSubCoSKUs()
                        }}
                      />
                    </Box>

                    <Box p={1}>
                      <SubmitButton
                        text="Close"
                        onClick={() => {
                          this.closeVendorSKUPopup()
                        }}
                      />
                    </Box>
                  </Box>
                }
              />

              <PopUp
                openStateVariable={
                  this.state.deleteVendorContactConfirmationVisible
                }
                onCloseFunction={() => {
                  this.setState({
                    deleteVendorContactConfirmationVisible: false,
                  });
                }}
                title="Are you sure?"
                largeScreen={this.state.largeScreen}
                dialogContent={
                  <>
                    <Box p={2}>
                      <Tooltip disableFocusListener title="YES">
                        <CheckCircleIcon
                          fontSize="large"
                          onClick={() => {
                            this.setState({
                              deleteVendorContactConfirmationVisible: false,
                            });
                            this.deleteVendorContact();
                          }}
                        />
                      </Tooltip>
                    </Box>
                    <Box p={2}>
                      <Tooltip disableFocusListener title="NO">
                        <CancelIcon
                          fontSize="large"
                          onClick={() => {
                            this.setState({
                              deleteVendorContactConfirmationVisible: false,
                              selectedVendorContactIndex: -1,
                            });
                          }}
                        />
                      </Tooltip>
                    </Box>
                  </>
                }
              />
            </TabPanel>

            <TabPanel>
              {this.state.newVendorContactOpen ? (
                <div className="transparent box wide center">
                  <h1>Enter Contact Details:</h1>
                  <Box p={1}>
                    <TextBox
                      required
                      type="text"
                      label="Name"
                      onKeyDown={(e) => {}}
                      value={this.state.newVendorContactName}
                      onChange={(event) => {
                        const { value } = event.target;
                        this.setInputValue("newVendorContactName", value);
                      }}
                    />
                  </Box>
                  <Box p={1}>
                    <TextBox
                      required
                      type="text"
                      label="Email"
                      onKeyDown={(e) => {}}
                      value={this.state.newVendorContactEmail}
                      onChange={(event) => {
                        const { value } = event.target;
                        this.setInputValue("newVendorContactEmail", value);
                      }}
                    />
                  </Box>
                  <Box p={1}>
                    <TextBox
                      required
                      type="text"
                      label="Contact Number"
                      onKeyDown={(e) => {}}
                      value={this.state.newVendorContactNumber}
                      onChange={(event) => {
                        const { value } = event.target;
                        this.setInputValue("newVendorContactNumber", value);
                      }}
                    />
                  </Box>
                  <Box p={1}>
                    <Box
                      display="flex"
                      flexDirection="row"
                      justifyContent="space-between"
                    >
                      <Box p={1}>
                        <h6>Address:</h6>
                      </Box>
                      {this.state.showAddAddressButton ? (
                        <Box p={1}>
                          <SubmitButton
                            onClick={() => {
                              this.setState({
                                showAddAddressPopUp: true,
                              });
                            }}
                            text="Add Address"
                          />
                        </Box>
                      ) : (
                        <></>
                      )}
                    </Box>
                    <DropdownList
                      filter
                      allowCreate="onFilter"
                      onCreate={() => this.handleAddressCreate()}
                      data={this.state.addresses}
                      value={this.state.newVendorContactAddress}
                      onChange={(val) =>
                        this.setInputValue("newVendorContactAddress", val)
                      }
                    />
                  </Box>
                  <br />
                  <FormControlLabel
                    disabled={false}
                    control={
                      <RedCheckBox
                        required
                        onChange={this.handleInputChange}
                        checked={this.state.newVendorContactStatus}
                        name="newVendorContactStatus"
                      />
                    }
                    label={
                      "Set this contact as the primary contact? The current primary contact name (" +
                      this.state.selectedVendorPrimaryContactName +
                      ") will be set as an alternative contact"
                    }
                  />
                  <br />
                  <br />
                  <SubmitButton
                    text="Submit New Vendor Contact"
                    disabled={false}
                    onClick={() => {
                      this.addContactToVendor();
                    }}
                  />
                  <SubmitButton
                    text="Close"
                    disabled={false}
                    onClick={() => {
                      this.setState({
                        newVendorContactOpen: false,
                        showAddAddressButton: false,
                        tabIndex: 2,
                      });
                    }}
                  />
                </div>
              ) : (
                <Box padding={2}>
                  <h4>
                    Please click the "Add a Contact" button shown in the "Vendor
                    Details" tab
                  </h4>
                </Box>
              )}
            </TabPanel>

            <TabPanel>
              {this.state.editVendorContactOpen ? (
                <div className="transparent box wide center">
                  <h1>Edit Contact Details:</h1>
                  <Box p={1}>
                    <TextBox
                      type="text"
                      label="Name"
                      onKeyDown={(e) => {}}
                      value={this.state.selectedVendorContactName}
                      onChange={(event) => {}}
                      disabled
                    />
                  </Box>
                  <Box p={1}>
                    <TextBox
                      type="text"
                      label="Email"
                      onKeyDown={(e) => {}}
                      value={this.state.selectedVendorContactEmail}
                      onChange={(event) => {
                        const { value } = event.target;
                        this.setInputValue("selectedVendorContactEmail", value);
                      }}
                    />
                  </Box>
                  <Box p={1}>
                    <TextBox
                      type="text"
                      label="Contact Number"
                      onKeyDown={(e) => {}}
                      value={this.state.selectedVendorContactNumber}
                      onChange={(event) => {
                        const { value } = event.target;
                        this.setInputValue(
                          "selectedVendorContactNumber",
                          value
                        );
                      }}
                    />
                  </Box>
                  <Box
                    display="flex"
                    flexDirection="row"
                    justifyContent="space-between"
                  >
                    <Box p={1}>
                      <h6>Address:</h6>
                    </Box>
                    {this.state.showAddAddressButton ? (
                      <Box p={1}>
                        <SubmitButton
                          text="Add Address"
                          onClick={() => {
                            this.setState({
                              showAddAddressPopUp: true,
                            });
                          }}
                        />
                      </Box>
                    ) : (
                      <></>
                    )}
                  </Box>
                  <Box p={1}>
                    <DropdownList
                      filter
                      allowCreate="onFilter"
                      onCreate={() => this.handleAddressCreate()}
                      data={this.state.addresses}
                      value={this.state.selectedVendorContactAddress}
                      onChange={(val) =>
                        this.setInputValue("selectedVendorContactAddress", val)
                      }
                    />
                  </Box>
                  <br />
                  Contact Status:{" "}
                  <strong>
                    {this.state.selectedVendorContactStatus
                      ? "Primary Contact"
                      : "Alternate Contact"}
                  </strong>
                  <br />
                  {this.state.selectedVendorContactStatus ? (
                    <SubmitButton
                      text="Remove As Primary Contact"
                      disabled={false}
                      onClick={() =>
                        this.removeVendorContactAsPrimaryConfirmation()
                      }
                    />
                  ) : (
                    <SubmitButton
                      text="Make Primary Contact"
                      disabled={false}
                      onClick={() =>
                        this.makeVendorContactAsPrimaryConfirmation()
                      }
                    />
                  )}
                  <br />
                  <SubmitButton
                    text="Submit Changes"
                    disabled={false}
                    onClick={() => {
                      this.submitChangesToVendorContact();
                    }}
                  />
                  <SubmitButton
                    text="Close"
                    disabled={false}
                    onClick={() => {
                      this.setState({
                        editVendorContactOpen: false,
                        showAddAddressButton: false,
                        tabIndex: 2,
                      });
                    }}
                  />
                  <PopUp
                    openStateVariable={
                      this.state.removeVendorContactAsPrimaryConfirmationVisible
                    }
                    onCloseFunction={() => {
                      this.setState({
                        removeVendorContactAsPrimaryConfirmationVisible: false,
                      });
                    }}
                    title="Are you sure?"
                    largeScreen={this.state.largeScreen}
                    dialogContent={
                      <>
                        <Box p={2}>
                          <Tooltip disableFocusListener title="YES">
                            <CheckCircleIcon
                              fontSize="large"
                              onClick={() => {
                                this.setState({
                                  removeVendorContactAsPrimaryConfirmationVisible: false,
                                });
                                this.removeVendorContactAsPrimary();
                              }}
                            />
                          </Tooltip>
                        </Box>
                        <Box p={2}>
                          <Tooltip disableFocusListener title="NO">
                            <CancelIcon
                              fontSize="large"
                              onClick={() => {
                                this.setState({
                                  removeVendorContactAsPrimaryConfirmationVisible: false,
                                });
                              }}
                            />
                          </Tooltip>
                        </Box>
                      </>
                    }
                  />
                  <PopUp
                    openStateVariable={
                      this.state.makeVendorContactAsPrimaryConfirmationVisible
                    }
                    onCloseFunction={() => {
                      this.setState({
                        makeVendorContactAsPrimaryConfirmationVisible: false,
                      });
                    }}
                    title="Are you sure?"
                    largeScreen={this.state.largeScreen}
                    dialogContent={
                      <Box display="flex" flexDirection="column">
                        <Box p={2}>
                          <strong>
                            Current Primary Contact:{" "}
                            {this.state.selectedVendorPrimaryContactName}
                          </strong>
                        </Box>
                        <Box display="flex" flexDirection="row">
                          <Box p={2}>
                            <Tooltip disableFocusListener title="YES">
                              <CheckCircleIcon
                                fontSize="large"
                                onClick={() => {
                                  this.setState({
                                    makeVendorContactAsPrimaryConfirmationVisible: false,
                                  });
                                  this.makeVendorContactAsPrimary();
                                }}
                              />
                            </Tooltip>
                          </Box>
                          <Box p={2}>
                            <Tooltip disableFocusListener title="NO">
                              <CancelIcon
                                fontSize="large"
                                onClick={() => {
                                  this.setState({
                                    makeVendorContactAsPrimaryConfirmationVisible: false,
                                  });
                                }}
                              />
                            </Tooltip>
                          </Box>
                        </Box>
                      </Box>
                    }
                  />
                </div>
              ) : (
                <Box padding={2}>
                  <h4>Please select a contact from the "Vendor Details" tab</h4>
                </Box>
              )}
            </TabPanel>

            <PopUp
              openStateVariable={this.state.showAddAddressPopUp}
              onCloseFunction={() => {
                this.setState({ showAddAddressPopUp: false });
              }}
              title="Enter the following details for the new address:"
              largeScreen={this.state.largeScreen}
              dialogContent={
                <>
                  <Box display="flex" flexDirection="row" flexWrap="wrap">
                    <Box p={1}>
                      <TextBox
                        type="text"
                        required
                        label="Address #1"
                        onKeyDown={(e) => {}}
                        value={this.state.newAddressLine1}
                        onChange={(event) => {
                          const { value } = event.target;
                          this.setInputValue("newAddressLine1", value);
                        }}
                      />
                    </Box>
                    <Box p={1}>
                      <TextBox
                        type="text"
                        label="Address #2"
                        onKeyDown={(e) => {}}
                        value={this.state.newAddressLine2}
                        onChange={(event) => {
                          const { value } = event.target;
                          this.setInputValue("newAddressLine2", value);
                        }}
                      />
                    </Box>
                    <Box p={1}>
                      <TextBox
                        type="text"
                        label="Suite #"
                        onKeyDown={(e) => {}}
                        value={this.state.newAddressSuite}
                        onChange={(event) => {
                          const { value } = event.target;
                          this.setInputValue("newAddressSuite", value);
                        }}
                      />
                    </Box>
                    <Box p={1}>
                      <TextBox
                        required
                        type="text"
                        label="City:"
                        onKeyDown={(e) => {}}
                        value={this.state.newAddressCity}
                        onChange={(event) => {
                          const { value } = event.target;
                          this.setInputValue("newAddressCity", value);
                        }}
                      />
                    </Box>
                    <Box p={1}>
                      <TextBox
                        required
                        type="text"
                        label="State / Province:"
                        onKeyDown={(e) => {}}
                        value={this.state.newAddressStateProvince}
                        onChange={(event) => {
                          const { value } = event.target;
                          this.setInputValue("newAddressStateProvince", value);
                        }}
                      />
                    </Box>
                    <Box p={1}>
                      <TextBox
                        required
                        type="text"
                        label="ZIP / Postal Code:"
                        onKeyDown={(e) => {}}
                        value={this.state.newAddressPostal}
                        onChange={(event) => {
                          const { value } = event.target;
                          this.setInputValue("newAddressPostal", value);
                        }}
                      />
                    </Box>
                    <Box p={1}>
                      <TextBox
                        required
                        label="Country:"
                        type="text"
                        onKeyDown={(e) => {}}
                        value={this.state.newAddressCountry}
                        onChange={(event) => {
                          const { value } = event.target;
                          this.setInputValue("newAddressCountry", value);
                        }}
                      />
                    </Box>
                  </Box>
                  <Box display="flex" flexDirection="column" p={2}>
                    <SubmitButton
                      text="Submit New Address"
                      onClick={() => this.submitNewAddress()}
                    />
                    <SubmitButton
                      text="Close"
                      disabled={false}
                      onClick={() => {
                        this.setState({
                          showAddAddressPopUp: false,
                        });
                      }}
                    />
                  </Box>
                </>
              }
            />

            <PopUp
              openStateVariable={this.state.showAddVendorTypePopUp}
              onCloseFunction={() => {
                this.setState({ showAddVendorTypePopUp: false });
              }}
              title="Enter the following details for the new vendor type:"
              largeScreen={this.state.largeScreen}
              dialogContent={
                <>
                  <Box display="flex" flexDirection="row" flexWrap="wrap">
                    <Box p={1}>
                      <TextBox
                        type="text"
                        required
                        label="Vendor Type Name"
                        onKeyDown={(e) => {}}
                        value={this.state.newVendorType}
                        onChange={(event) => {
                          const { value } = event.target;
                          this.setInputValue("newVendorType", value);
                        }}
                      />
                    </Box>
                    <Box p={1}>
                      <SubmitButton
                        text="Submit New Vendor Type"
                        onClick={() => this.submitNewVendorType()}
                      />
                    </Box>
                    <Box p={1}>
                      <SubmitButton
                        text="Close"
                        disabled={false}
                        onClick={() => {
                          this.setState({
                            showAddVendorTypePopUp: false,
                          });
                        }}
                      />
                    </Box>
                  </Box>
                </>
              }
            />
          </Tabs>
        </div>
      </div>
    );
  }
}

export default Vendors;
