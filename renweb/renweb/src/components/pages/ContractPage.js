import React from "react";
import { Tab, Tabs, TabList, TabPanel } from "react-tabs";
import "./react-tabs.css";
import UserStore from "../../stores/UserStore";
import { DropdownList, Multiselect } from "react-widgets";
import InputField from "../reusableComponents/InputField";
import SubmitButton from "../reusableComponents/SubmitButton";
import Modal from "react-modal";
import Can from "../authentication/Can";
import {
  createAndDownloadWorkbook,
  readFileReturnHTML,
  readFileReturnJSON,
} from "../common/excel";
import Table from "../reusableComponents/ReactTable";
import { alertService } from "../common/alert.service";
import {
  Box,
  DialogContent,
  DialogTitle,
  Dialog,
  Grid,
  FormControlLabel,
  Checkbox,
} from "@material-ui/core";
import TableControlled from "../reusableComponents/TableControlled";
import PopUp from "../reusableComponents/PopUp";
import TextBox from "../reusableComponents/TextBox";
import { withStyles } from "@material-ui/core/styles";
import { red } from "@material-ui/core/colors";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import Tooltip from "@material-ui/core/Tooltip";
import { timeout } from "rxjs/operators";
import CircularProgressWithLabel from "../reusableComponents/CircularProgressWithLabel";
import Collapsible from "../reusableComponents/Collapsible";
import { utils, writeFile } from "xlsx";

Modal.setAppElement("#root");

class Contract extends React.Component {
  constructor(props) {
    super(props);
    this._isMounted = false;
    this.state = {
      //UI field
      buttonDisabled: false,
      openModal: false,
      //Lists populated from DB
      allLocations: [],
      allSKUs: [],
      jobsList: [],
      routeList: [],
      productsList: [],
      productsListForDropDowns: [],
      contractsList: [],
      employeesList: [],
      shipMethodsList: [],
      customersList: [],
      currencyList: [],
      allEnabledStatuses: [],
      allBidStatuses: [],
      subCoVendors:[],
      allCorporateEntities:[],
      //Add job field
      addJobName: "",
      addJobRouteName: "",
      //contract fields
      contractColumns: [
        {
          Header: "Customer Name",
          accessor: "customer.name",
        },
        {
          Header: "Name",
          accessor: "name",
        },
        {
          Header: "Status",
          accessor: "status.name",
        },
      ],
      addContractName: "",
      addContractCustomerName: "",
      addContractSpreadsheetName: "",
      selectedContractID: -1,
      selectedContractIndex: -1,
      selectedContractName: "",
      selectedContractTAT: "",
      selectedContractAgingValue: "",
      selectedContractWarranty: "",
      selectedContractPrimaryContact: "",
      selectedContractShipMethod: "",
      selectedContractCustomer: "",
      selectedContractCustomerTax: "",
      selectedContractRepairPrice: "",
      selectedContractTestOnlyPrice: "",
      selectedContractNTFPrice: "",
      selectedContractJobType: "",
      selectedContractCorporateEntity: "",
      selectedContractCurrencyType: "",
      selectedContractNewSKU: {},
      selectedContractPrices: [],
      selectedContractPriceSKUFilter: "",
      //Historical SKU table
      selectedPriceForSKU: "",
      openPriceSelectedPopUp: false,
      historicalPricesForSKU: [],
      loadingHistoricalSKUTable: false,
      SKUcolumns: [
        {
          Header: "Historical Repair Price",
          accessor: "repairPrice",
        },
        {
          Header: "Historical No Trouble Found Price",
          accessor: "NTFPrice",
        },
        {
          Header: "Historical Test Only Price",
          accessor: "testOnlyPrice",
        },
        {
          Header: "Historical SubCo Price",
          accessor: "subCoPrice",
        },
      ],
      //Pricing Fields
      pricingColumns: [
        { Header: "SLA", accessor: "contract.name" },
        { Header: "SKU", accessor: "revision.product.sku" },
        { Header: "Hardware Rev", accessor: "revision.hardware_revision" },
        { Header: "Software Rev", accessor: "revision.software_revision" },
        { Header: "Job Type", accessor: "jobtype.name" },
        { Header: "Price", accessor: "price" },
        { Header: "Currency", accessor: "currency.name" },
      ],
      //Contract Row Table Fields
      contractTableColumns: [
        {
          Header: "SKU",
          accessor: "revision.product.sku",
        },
        {
          Header: "CLEI",
          accessor: "revision.product.clei",
        },
        {
          Header: "Job Type",
          accessor: "jobtype.name",
        },
        {
          Header: "Price",
          accessor: "price",
        },
        {
          Header: "Status",
          accessor: "status.name",
        },
      ],
      SKUFilter: "",
      contractFilter: { name: "none" },
      filteredPrices: [],
      pricePreview: "",
      uploadButtonDisabled: true,

      //for popups in mobile dimensions
      largeScreen: true,

      //contract filter states
      filter1: "",
      filter2: false,

      //logged in user state
      user: {},

      //contract row deletion
      openDeleteProductConfirmPopup: false,

      //selected contract field states
      selectedContractProductIndex: -1,
      selectedContractProductTAT: 21,
      selectedContractProductPrice: "",
      selectedContractProductSKU: "",
      selectedContractProductCLEI: "",
      selectedContractProductNSN: "",
      selectedContractProductJobType: "",
      selectedContractProductStatus: "",
      selectedContractProductCurrencyType: "",
      selectedContractProductHardwareRevision: "",
      selectedContractProductSoftwareRevision: "",
      selectedContractProductAlternatives:[],
      selectedContractProductRequiredStockLevel:null,
      selectedContractProductRestockLevel:null,
      selectedContractProductCustomerFilter: "",
      selectedContractProductPlatform: "",
      selectedContractProductEnablementStatus: "",
      selectedContractProductEnablementStatusOttawa: "",
      selectedContractProductEnablementStatusDallas: "",
      selectedContractProductWinningBidder: "",
      selectedContractProductWinningBidPrice: "",

      //new SKU addition
      showAddNewSKUPopUp: false,

      //new or edit contract row popup
      showContractRowPopUp: false,

      //Contract sheet upload
      bidUploadingInProgress: false,
      bidUploadMessage: "",
      bidSubmissionSuccessOpen: false,
      bidLoadingProgressValue: 0,
      bidLoadingCurrentIndex: 0,
      bidsOkay: true,
      bidsFromSheet: [],
      bidUnitsList: [],
      bidsSheetWorker: undefined,
      continueUpload: true,
      existingUnitInContractPopUp: false,
      existingUnit: [],
      awaitingUserInput: true,
      bidsToRemove: [],

      //edit pricing modal
      openPricingModal: false,

      //customer link
      showCustomerLink: false,

      //when issues arise in uploading bid units due to database related errors, keep track of the number of unsuccesfully uploaded bids
      bidsUnitsUploadFailCount: 0, 
    };
    this.handleInputChange = this.handleInputChange.bind(this);
    this.removeProductFromContractConfirmation = this.removeProductFromContractConfirmation.bind(
      this
    );
    this.handleSKUCreate = this.handleSKUCreate.bind(this);
  }

  goToCustomer(){
    if (this.state.selectedContractCustomer === ""){
      this.props.goToCustomer(this.state.addContractCustomerName)
    } else {
      this.props.goToCustomer(this.state.selectedContractCustomer)
    }
  }

  handleSKUCreate(sku) {
    this.createNewProductEntry(sku);
  }

  async componentDidMount() {
    this._isMounted = true;
    this.updateDimensions();
    window.addEventListener("resize", this.updateDimensions.bind(this));
    await this.getRoutes();
    await this.getJobs();
    await this.getContractsWithoutPrices(0, 10, ["", false]);
    this._isMounted && this.setState({ loadedDetails: true });
    await this.getUser();
    await this.getEmployees();
    await this.getShipMethods();
    await this.getCustomerNames();
    await this.getProducts(0, 100, ["", ""]);
    await this.getCurrencies();
    await this.getEnabledStatuses();
    await this.getBidStatuses();
    await this.getLocations();
    await this.getSubCoVendors();
    await this.getAllCorporateEntities();
    await this.getSKUsOnly("");
    if (this.props.slaHidden === false){//If you are landing on this age from selecting an SLA associated with a SKU in the Products page
      this.selectContract(this.state.contractsList.map(contract => contract.name).indexOf(this.props.slaName))
      await this.getPrices(0,10,[this.props.slaSKU,this.props.slaName])
    } else {
      await this.getPrices(0, 10, ["", ""]);
    }
  }

  async componentWillUnmount() {
    this._isMounted = false;
    window.removeEventListener("resize", this.updateDimensions.bind(this));
  }

  removeProductFromContractConfirmation(index) {
    this.setInputValue("openDeleteProductConfirmPopup", true);
    this.setInputValue("productToRemoveIndex", index);
  }

  
  
  DownloadContractAsExcel() {
    var sheetData = [
      [
        "CLEI",
        "SKU",
        "TAT",
        "Price",
        "Job Type",
        "Currency Type",
        "Status",
        "Hardware Revision",
        "Software Revision",
        "SubCo Vendor",
      ],
    ];
    (this.state.contractsList[this.state.selectedContractIndex].productRevisions?
      this.state.contractsList[this.state.selectedContractIndex].productRevisions:[]).forEach((rev) => {
      sheetData.push([
        rev.productRevision.productRevisionDetails.clei,
        rev.productRevision.productRevisionDetails.sku,
        rev.tat,
        rev.price,
        rev.jobtype.name,
        rev.currency.name,
        rev.status,
        rev.productRevision.hardwareRevision,
        rev.productRevision.softwareRevision,
      ]);
    });
    var today = new Date();
    var jsonData = {
      workbook:
        this.state.selectedContractName + 
        " SLA " +
        today.getDate() +
        "-" +
        today.getMonth() +
        "-" +
        today.getFullYear() +
        ".xlsx",
      sheets: [{ name: "SLA Prices", data: sheetData }],
    };
    var wb = utils.book_new();
    jsonData.sheets.forEach((sheet) => {
      wb.SheetNames.push(sheet.name);
      var ws = utils.aoa_to_sheet(sheet.data);
      wb.Sheets[sheet.name] = ws;
    });
    writeFile(wb, jsonData.workbook);
    //createAndDownloadWorkbook(jsonData);
  }

  handleInputChange(event) {
    const target = event.target;
    const value = target.type === "checkbox" ? target.checked : target.value;
    const name = target.name;

    this._isMounted && this.setState(
      {
        [name]: value,
      },
      () => {
        if (name === "filter2") {
          this.applyContractsFilter();
        }
        if (name === "filter1") {
          this.applyContractsFilter();
        }
      }
    );
  }

  applyContractsFilter() {
    this.getContractsWithoutPrices(0, this.state.bidsPageSize, [
      this.state.filter1,
      this.state.filter2,
    ]);
  }

  applyHistoricalSKUFilter() {
    this.getHistoricalPricesForSKU(0, this.state.pageSize, [
      this.state.selectedContractPrices[this.state.selectedContractProductIndex]
        ? this.state.selectedContractPrices[this.state.selectedContractProductIndex]
            .revision.product.sku
        : this.state.selectedContractNewSKU.sku,
      this.state.selectedContractProductCustomerFilter,
      this.state.selectedContractProductJobType,
    ]);
  }

  applyFilter() {
    this.getPrices(0, this.state.pricesPageSize, [
      this.state.SKUFilter,
      this.state.contractFilter,
    ]);
  }
  dropDownSkuFilter(searchTerm) {
    this._isMounted && this.setState({
      productsListForDropDowns: this.state.productsList
        .filter((item) => item.sku.includes(searchTerm))
        .slice(0, 1000),
    });
  }

  updateDimensions() {
    if (window.innerWidth > 960) {
      this.setInputValue('largeScreen',true)
    } else {
      this.setInputValue('largeScreen',false)
    }
  }

  updateContractRow(index) {
    this.setInputValue("selectedContractProductIndex", index);
    this.setInputValue(
      "selectedContractProductTAT",
      this.state.selectedContractPrices[index]
        .tat
        ? this.state.selectedContractPrices[index]
            .tat
        : 21
    );
    this.setInputValue(
      "selectedContractProductPrice",
      this.state.selectedContractPrices[index]
        .price
    );
    this.setInputValue(
      "selectedContractProductSKU",
      this.state.selectedContractPrices[index]
        .revision.product.sku
    );
    this.setInputValue(
      "selectedContractProductCLEI",
      this.state.selectedContractPrices[index]
        .revision.product.clei
    );
    this.setInputValue(
      "selectedContractProductNSN",
      this.state.selectedContractPrices[index]
        .revision.product.nsn
    );
    this.setInputValue(
      "selectedContractProductJobType",
      this.state.selectedContractPrices[index]
        .jobtype.name
    );
    this.setInputValue(
      "selectedContractProductStatus",
      this.state.selectedContractPrices[index]
        .statusType
        ? this.state.selectedContractPrices[index]
            .statusType.name
        : "Bid Won"
    );
    this.setInputValue(
      "selectedContractProductCurrencyType",
      this.state.selectedContractPrices[index]
        .currency.name
    );
    this.setInputValue(
      "selectedContractProductHardwareRevision",
      this.state.selectedContractPrices[index]
        .revision.hardwareRevision
    );
    this.setInputValue(
      "selectedContractProductSoftwareRevision",
      this.state.selectedContractPrices[index]
        .revision.softwareRevision
    );
    this.setInputValue(
      "selectedContractProductAlternatives",
      this.state.selectedContractPrices[index]
        .alternatives?
        this.state.selectedContractPrices[index].alternatives.map((alt) => {return alt.sku}):[]
    );
    this.setInputValue("selectedContractProductRequiredStockLevel", this.state.selectedContractPrices[index].unitRequirements?
    this.state.selectedContractPrices[index].unitRequirements.riLevel:null);
    this.setInputValue("selectedContractProductRestockLevel", this.state.selectedContractPrices[index].unitRequirements?
    this.state.selectedContractPrices[index].unitRequirements.rsLevel:null);
    this.setInputValue(
      "selectedContractProductCustomerFilter",
      this.state.customersList[0]
    );
    this.setInputValue(
      "selectedContractProductPlatform",
      this.state.selectedContractPrices[index]
        .revision.product.platform.name
    );
    let loc1ID =
      (this.state.selectedContractPrices[index]
        .revision.product.enabled[0].location_id === 1
        ? "Ottawa"
        : "Dallas") +
      " - " +
      this.state.selectedContractPrices[index]
        .revision.product.enabled[0].enabled_status.status;
    let loc2ID =
      (this.state.selectedContractPrices[index]
        .revision.product.enabled[1].location_id === 2
        ? "Dallas"
        : "Ottawa") +
      " - " +
      this.state.selectedContractPrices[index]
        .revision.product.enabled[1].enabled_status.status;
    this.setInputValue(
      "selectedContractProductEnablementStatus",
      loc1ID + " , " + loc2ID
    );
    this.setInputValue(
      "selectedContractProductEnablementStatusOttawa",
      loc1ID.split(" - ")[0] === "Ottawa" ? loc1ID : loc2ID
    );
    this.setInputValue(
      "selectedContractProductEnablementStatusDallas",
      loc1ID.split(" - ")[0] === "Dallas" ? loc1ID : loc2ID
    );
  }

  closeContract(){
    this.setInputValue("openModal", false);
    this.setInputValue("selectedContractNTFPrice", "");
    this.setInputValue(
      "selectedContractTestOnlyPrice",
      ""
    );
    this.setInputValue("selectedContractRepairPrice", "");
    this.setInputValue("selectedContractTAT", "");
    this.setInputValue("selectedContractAgingValue", "");
    this.setInputValue("selectedContractWarranty", "");
    this.setInputValue("selectedContractJobType", "");
    this.setInputValue("selectedContractCorporateEntity", "");
    this.setInputValue(
      "selectedContractCurrencyType",
      ""
    );
    this.setInputValue("addContractCustomerName", "");
    this.setInputValue("addContractSpreadsheetName", "");
    this.setInputValue("addContractName", "");
  }

  closeContractRow(){
    this.setInputValue(
      "selectedContractProductPlatform",
      ""
    );
    this.setInputValue("selectedContractProductIndex", -1);
    this.setInputValue(
      "selectedContractProductEnablementStatus",
      ""
    );
    this.setInputValue("selectedContractProductTAT", 21);
    this.setInputValue("selectedContractProductPrice", "");
    this.setInputValue("selectedContractProductSKU", "");
    this.setInputValue("selectedContractProductCLEI", "");
    this.setInputValue("selectedContractProductNSN", "");
    //this._isMounted && this.setState({ selectedContractProductJobType: "" });
    this.setInputValue('selectedContractProductJobType','')
    this.setInputValue("selectedContractProductStatus", "");
    this.setInputValue(
      "selectedContractProductCurrencyType",
      ""
    );
    this.setInputValue(
      "selectedContractProductHardwareRevision",
      ""
    );
    this.setInputValue(
      "selectedContractProductSoftwareRevision",
      ""
    );
    this.setInputValue(
      "selectedContractProductWinningBidder",
      ""
    );
    this.setInputValue(
      "selectedContractProductWinningBidPrice",
      ""
    );
    this.setInputValue("showContractRowPopUp", false);
    this.setInputValue("openModal", true);
  }

  async createNewProductEntry(missingUnit) {
    try {
      let res = await fetch("/createNewProductEntry", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: missingUnit,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
      } else if (result && result.success === false) {
      }
    } catch (e) {
      console.log(e);
    }
  }

  async downloadSampleSheet() {
    var sheetData = [
      [
        "SKU",
        "CLEI7",
        "Job Type",
        "Hardware Revision",
        "Software Revision",
        "Price",
        "Currency Type",
        "TAT",
        "Location",
        "Required Stock Level",
        "Restock Level",
        "Alternate Replacement (SKU)",
        "SubCo Vendor",
      ],
    ];
    var sampleList = [
      {
        SKU: "542-0423",
        CLEI7: "Unspecified",
        JobType: "Repair",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        Price: "$20.00",
        CurrencyType: "CAD",
        TAT: 21,
        Location: "Ottawa",
        RequiredStockLevel: "20",
        RestockLevel: "20",
        AlternateReplacement: "R-UN375D",
        SubCoVendor:"",
      },
      {
        SKU: "NTCF07NQ",
        CLEI7: "Unspecified",
        JobType: "Repair",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        Price: "$40.00",
        CurrencyType: "CAD",
        TAT: 21,
        Location: "Ottawa",
        RequiredStockLevel: "20",
        RestockLevel: "20",
        AlternateReplacement: "542-0423",
        SubCoVendor:"",
      },
      {
        SKU: "R-UN375D",
        CLEI7: "Unspecified",
        JobType: "Repair",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        Price: "$30.00",
        CurrencyType: "CAD",
        TAT: 21,
        Location: "Ottawa",
        RequiredStockLevel: "20",
        RestockLevel: "20",
        AlternateReplacement: "NTCF07NQ",
        SubCoVendor:"",
      },
    ];
    sampleList.forEach((prod) => {
      sheetData.push([
        prod.SKU,
        prod.CLEI7,
        prod.JobType,
        prod.HardwareRevision,
        prod.SoftwareRevision,
        prod.Price,
        prod.CurrencyType,
        prod.TAT,
        prod.Location,
        prod.RequiredStockLevel,
        prod.RestockLevel,
        prod.AlternateReplacement,
        prod.SubCoVendor,
      ]);
    });

    var today = new Date();
    var jsonData = {
      workbook:
        "Sample Bid Spreadsheet " +
        today.getDate() +
        "-" +
        (today.getMonth() + 1) +
        "-" +
        today.getFullYear() +
        ".xlsx",
      sheets: [{ name: "SLA Rows", data: sheetData }],
    };
    createAndDownloadWorkbook(jsonData);
  }

  async getAllCorporateEntities(){
    try {
      let res = await fetch("/getAllCorporateEntities", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        }
      });

      let result = await res.json();
      if (result.success === true) {
        console.log("Got corporate entities")
        this._isMounted && this.setState({ 
          allCorporateEntities: result.corporateEntities?result.corporateEntities:[] 
        });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getBidStatuses() {
    try {
      let res = await fetch("/getBidStatuses", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result.bidStatuses && result.success) {
        console.log("Got bid statuses")
        let statusNames = [];
        result.bidStatuses.forEach((element) => {
          statusNames.push(element.name);
        });
        this._isMounted && this.setState({ allBidStatuses: statusNames });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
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
        console.log("Got subco vendors")
        this._isMounted && this.setState({ subCoVendors: result.subCoVendors });
      } else if (result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async contractCompleted() {
    try {
      let res = await fetch("/contractCompleted", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contractID: this.state.contractsList[this.state.selectedContractIndex]
            .id,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success("Successfully set the SLA as complete.");
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async saveBidRowUpdates() {
    if (
      (this.state.selectedContractProductIndex === -1 &&
        this.state.selectedContractNewSKU.sku === "") ||
      !this.state.selectedContractID ||
      !this.state.selectedContractName ||
      !this.state.selectedContractCustomer ||
      !this.state.selectedContractTAT ||
      !this.state.selectedContractWarranty ||
      this.state.selectedContractID === -1 ||
      this.state.selectedContractName === "" ||
      this.state.selectedContractCustomer === "" ||
      this.state.selectedContractTAT === "" ||
      this.state.selectedContractWarranty === ""
    ) {
      alertService.error(
        "Missing Info. Please ensure you have filled in all the details before saving."
      );
      return;
    }

    try {
      let res = await fetch("/saveBidRowUpdates", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tat: this.state.selectedContractProductTAT,
          price: '$'+parseFloat(this.state.selectedContractProductPrice.replace('$','')).toFixed(2).toString(),
          status: this.state.selectedContractProductStatus,
          currencyType: this.state.selectedContractProductCurrencyType,
          hardwareRevision: this.state.selectedContractProductHardwareRevision.replace("'","''"),
          softwareRevision: this.state.selectedContractProductSoftwareRevision.replace("'","''"),
          alternatives: this.state.selectedContractProductAlternatives,
          requiredStockLevel: this.state.selectedContractProductRequiredStockLevel,
          restockLevel: this.state.selectedContractProductRestockLevel,
          jobType: this.state.selectedContractProductJobType,
          bidID: this.state.contractsList[this.state.selectedContractIndex].id,
          revID:
            this.state.selectedContractProductIndex !== -1
              ? this.state.contractsList[this.state.selectedContractIndex]
                  .productRevisions[this.state.selectedContractProductIndex]
                  .productRevision.revID
              : this.state.selectedContractNewSKU.revision_id,
          ottawaStatus: this.state
            .selectedContractProductEnablementStatusOttawa,
          dallasStatus: this.state
            .selectedContractProductEnablementStatusDallas,
          winner: this.state.selectedContractProductWinningBidder.replace("'","''"),
          winningBidPrice:
            this.state.selectedContractProductWinningBidder === ""
              ? '$'+parseFloat(this.state.selectedContractProductWinningBidPrice.replace('$','')).toFixed(2).toString()
              : '$'+parseFloat(this.state.selectedContractProductPrice.replace('$','')).toFixed(2).toString(),
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success("Successfully updated this bid row.");
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async newPriceForAllBidRows() {
    try {
      let res = await fetch("/newPriceForAllBidRows", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          selectedPrice: '$'+this.state.selectedPriceForSKU.toString().replace('$',''),
          bidID: this.state.contractsList[this.state.selectedContractIndex].id,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success(
          "Successfully updated the price for all of the bid rows."
        );
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async newPriceForSKUFamily() {
    try {
      let res = await fetch("/newPriceForSKUFamily", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          selectedPrice: '$'+this.state.selectedPriceForSKU.toString().replace('$',''),
          sku: this.state.contractsList[this.state.selectedContractIndex]
            .productRevisions[this.state.selectedContractProductIndex]
            .productRevision.productRevisionDetails.sku,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success(
          "Successfully updated the price for all bid rows associated with this SKU family."
        );
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getLocations() {
    try {
      let res = await fetch("/getLocations", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        console.log("Got locations")
        let locations = [];
        result.locations.forEach((element) => {
          locations.push(element);
        });
        this._isMounted && this.setState({ allLocations: locations });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getHistoricalPricesForSKU(pageIndex, pageSize, filters) {
    this.setInputValue('loadingHistoricalSKUTable',true)
    this.setInputValue('pageSize',pageSize)
    try {
      let res = await fetch("/getHistoricalPricesForSKU", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pageIndex: pageIndex,
          pageSize: pageSize,
          SKUFilter: filters[0],
          customerFilter: filters[1].replace("'","''"),
          jobTypeFilter: filters[2],
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        if (result.total != 0) {
          let pricingRows = result.products;
          let pricingRowsUpdated = result.products;
          pricingRows.forEach((row) => {
            pricingRowsUpdated[pricingRows.indexOf(row)].repairPrice =
              row.jobType.name === "Repair" ? row.price.toString().replace('$','') : "";

            pricingRowsUpdated[pricingRows.indexOf(row)].testOnlyPrice =
              row.jobType.name === "Test" ? row.price.toString().replace('$','') : "";

            pricingRowsUpdated[pricingRows.indexOf(row)].subCoPrice =
              row.jobType.name === "SubCo" ? row.price.toString().replace('$','') : "";

            pricingRowsUpdated[pricingRows.indexOf(row)].NTFPrice =
              row.jobType.name !== "Repair" &&
              row.jobType.name !== "Test" &&
              row.jobType.name !== "SubCo"
                ? row.price.toString().replace('$','')
                : "";
          });

          this._isMounted && this.setState({
            historicalPricesForSKU: pricingRowsUpdated,
            pageCount: Math.ceil(result.total / pageSize),
          });
        }
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue("loadingHistoricalSKUTable",false)
  }

  async getEnabledStatuses() {
    try {
      let res = await fetch("/getEnabledStatuses", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result.enabledStatuses && result.success) {
        console.log("Got enabled statuses")
        let enabledStatuses = [];
        result.enabledStatuses.forEach((element) => {
          enabledStatuses.push(element.status);
        });
        this._isMounted && this.setState({ allEnabledStatuses: enabledStatuses });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getSKUsOnly(skufilter) {
    try {
      let res = await fetch("/getSKUsOnly", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          SKUFilter: skufilter,
        }),
      });

      let result = await res.json();
      if (result.skus && result.success) {
        console.log("Got SKUs")
        let resultSKUList = [];
        result.skus.forEach((element) => {
          resultSKUList.push(element);
        });
        this._isMounted && this.setState({ allSKUs: resultSKUList });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async removeThisProductFromContract() {
    try {
      let res = await fetch("/removeThisProductFromBid", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bidID: this.state.contractsList[this.state.selectedContractIndex].id,
          revisionID: this.state.contractsList[this.state.selectedContractIndex]
            .productRevisions[this.state.productToRemoveIndex].productRevision
            .revID,
          jobTypeID: this.state.contractsList[this.state.selectedContractIndex]
            .productRevisions[this.state.productToRemoveIndex].jobtype.id,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
        alertService.success(
          "Successfully deleted the selected product from the associated bid."
        );
      } else if (result && result.success === false) {
        alertService.error(result.msg);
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
        this._isMounted && this.setState({ user: result.user });
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getPrices(pageIndex, pageSize, filters) {
    if (this.state.selectedContractName === ""){ //If the table being updated is the main price list under the SLA tab
      this.setInputValue("loadingPricesTable",true)
      this.setInputValue("pricesPageSize", pageSize)
      this.setInputValue("filteredPrices", [])
    } else {
      this.setInputValue("loadingSelectedContractPricesTable", true)
      this.setInputValue("selectedContractPrices", [])
      this.setInputValue("selectedContractPricesPageSize", pageSize)
    }
    try {
      let res = await fetch("/getPrices", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pageIndex: pageIndex,
          pageSize: pageSize,
          SKUFilter: filters[0],
          contractFilter: filters[1].replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        if (this.state.selectedContractName === ""){ //If the table being updated is the main price list under the SLA tab
          this._isMounted && this.setState({
            filteredPrices: result.prices || [],
            pricesPageCount: Math.ceil(result.total / pageSize),
          });
        } else {
          this._isMounted && this.setState({
            selectedContractPrices: result.prices || [],
            selectedContractPricesPageCount: Math.ceil(result.total / pageSize),
            loadingSelectedContractPricesTable: false,
          }, () => {
            let selectedContractCurrentPriceList = this.state.selectedContractPrices;
            if (this.state.selectedContractPrices){
              this.state.selectedContractPrices.forEach((prod) => {
          
                selectedContractCurrentPriceList[
                  this.state.selectedContractPrices.indexOf(prod)
                ].repairPrice =
                  this.state.selectedContractPrices[
                    this.state.selectedContractPrices.indexOf(prod)
                  ].jobtype.name === "Repair"
                    ? '$'+this.state.selectedContractPrices[
                      this.state.selectedContractPrices.indexOf(prod)
                    ].price
                    : "";
          
                selectedContractCurrentPriceList[
                  this.state.selectedContractPrices.indexOf(prod)
                ].testOnlyPrice =
                  this.state.selectedContractPrices[
                    this.state.selectedContractPrices.indexOf(prod)
                  ].jobtype.name === "Test"
                    ? '$'+this.state.selectedContractPrices[
                      this.state.selectedContractPrices.indexOf(prod)
                    ].price
                    : "";
          
                selectedContractCurrentPriceList[
                  this.state.selectedContractPrices.indexOf(prod)
                ].NTFPrice =
                  this.state.selectedContractPrices[
                    this.state.selectedContractPrices.indexOf(prod)
                  ].jobtype.name !== "Test" &&
                  this.state.selectedContractPrices[
                    this.state.selectedContractPrices.indexOf(prod)
                  ].jobtype.name !== "Repair"
                    ? '$'+this.state.selectedContractPrices[
                      this.state.selectedContractPrices.indexOf(prod)
                    ].price
                    : "";
              }); 
            }
        
            this._isMounted && this.setState({
              selectedContractPrices: selectedContractCurrentPriceList,
            });

          });
        }
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue("loadingPricesTable", false)
  }
  async appendProduct() {
    this.state.filteredPrices.forEach((price) => {
      price.product = this.state.productsList.filter(
        (prod) => prod.id === price.revision.product_id
      )[0];
    });
    this.applyFilter();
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
        console.log("Got currencies")
        this._isMounted && this.setState({ currencyList: result.currencies });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getProducts(pageIndex, pageSize, filters) {
    try {
      let res = await fetch("/getProducts", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pageIndex: pageIndex,
          pageSize: pageSize,
          SKUFilter: filters[0],
          descriptionFilter: filters[1].replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        console.log("Got products")
        this._isMounted && this.setState({
          productsList: result.products || [],
          productsListForDropDowns: result.products.slice(0, 1000) || [],
        });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getShipMethods() {
    try {
      let res = await fetch("/getShipMethods", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        console.log("Got ship methods")
        this._isMounted && this.setState({ shipMethodsList: result.shipMethods });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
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
        this._isMounted && this.setState({ employeesList: result.employees });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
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
        this._isMounted && this.setState({
          customersList: result.customers,
        });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getRoutes() {
    try {
      let res = await fetch("/getRoutes", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        console.log("Got routes")
        this._isMounted && this.setState({ routeList: result.routes });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getJobs() {
    try {
      let res = await fetch("/getJobs", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        console.log("Got jobs")
        this._isMounted && this.setState({ jobsList: result.jobs });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async deletePricing() {
    if (!this.selectedPricingID === -1) {
      return;
    }
    this.setInputValue('buttonDisabled', true)
    try {
      let res = await fetch("/deletePricing", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: this.state.selectedPricingID,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        alertService.success("Successfully deleted pricing");
        this.getPrices(0, 10, ["", ""]);
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue("buttonDisabled",false)
    this.setInputValue("openPricingModal",false)
  }
  async deleteContract() {
    if (!this.selectedContractID === -1) {
      return;
    }
    this.setInputValue('buttonDisabled', true)
    try {
      let res = await fetch("/deleteContract", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: this.state.selectedContractID,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        alertService.success("Successfully deleted contract");
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue("buttonDisabled",false)
    this.setInputValue("openModal",false)
  }
  async savePricing() {
    if (
      !this.state.selectedPricingContract ||
      !this.state.selectedPricingSKU ||
      !this.state.selectedPricingSKURevision ||
      !this.state.selectedPricingJobType ||
      !this.state.selectedPricingCurrency ||
      !this.state.selectedPricingPrice
    ) {
      return;
    }
    this.setInputValue("buttonDisabled",true)
    try {
      let res = await fetch("/savePricing", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: this.state.selectedPricingID,
          contract: this.state.selectedPricingContract.replace("'","''"),
          sku: this.state.selectedPricingSKU,
          revision: this.state.selectedPricingSKURevision,
          job: this.state.selectedPricingJobType,
          currency: this.state.selectedPricingCurrency,
          price: '$'+parseFloat(this.state.selectedPricingPrice.replace('$','')).toFixed(2).toString(),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        alertService.success("Successfully saved pricing");
        this.getPrices(0, 10, ["", ""]);
        this.getContractsWithoutPrices(0, 10, ["", this.state.filter2]);
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue("buttonDisabled",false)
    this.setInputValue("openPricingModal",false)
  }
  async deleteJob() {
    if (
      !this.state.selectedJobToDelete ||
      this.state.selectedJobToDelete === ""
    ) {
      return;
    } else if (this.state.selectedJobToDelete.count > 0) {
      alertService.warn(
        "This job type is currently used on some SLAs. You must delete the pricing entries for these job types before you can continue."
      );
      return;
    }
    this.setInputValue("buttonDisabled",false)
    try {
      let res = await fetch("/deleteJob", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: this.state.selectedJobToDelete.id,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setInputValue("selectedJobToDelete","")
        this.getJobs();
        alertService.success("Successfully Deleted Job");
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue("buttonDisabled",false)
  }
  async addJob() {
    if (
      !this.state.addJobName ||
      this.state.addJobName === "" ||
      !this.state.addJobRouteName ||
      this.state.addJobRouteName === ""
    ) {
      return;
    }
    this.setInputValue("buttonDisabled", true)
    try {
      let res = await fetch("/addJob", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jobName: this.state.addJobName,
          routeName: this.state.addJobRouteName,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setInputValue("addJobName", "");
        this.getJobs();
        alertService.success("Succesfully added job!");
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue("buttonDisabled", false)
  }
  async saveContract() {
    if (
      (this.state.selectedContractIndex === -1 &&
        this.state.addContractName === "") ||
      !this.state.selectedContractID ||
      !this.state.selectedContractName ||
      !this.state.selectedContractCustomer ||
      !this.state.selectedContractTAT ||
      !this.state.selectedContractWarranty ||
      (this.state.selectedContractID === -1 && this.state.selectedContractIndex !== -1) ||
      this.state.selectedContractName === "" ||
      this.state.selectedContractCustomer === "" ||
      this.state.selectedContractTAT === "" ||
      this.state.selectedContractWarranty === "" ||
      (this.state.selectedContractRepairPrice === "" && this.state.selectedContractNTFPrice === "" && this.state.selectedContractTestOnlyPrice === "") ||
      this.state.selectedContractJobType === "" ||
      this.state.selectedContractCorporateEntity === "" ||
      this.state.selectedContractCurrencyType === ""
    ) {
      alertService.error(
        "Missing Info. Please ensure you have filled in all the details before saving."
      );
      return;
    }
    this.setInputValue("buttonDisabled", true)

    let newContractID;
    try {
      let res = await fetch("/saveContract", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: this.state.selectedContractID,
          name: this.state.selectedContractName.replace("'","''"),
          customer: this.state.contractsList[this.state.selectedContractIndex]?this.state.contractsList[this.state.selectedContractIndex].customer.name:this.state.customersList[0],
          tax: this.state.selectedContractCustomerTax,
          TAT: this.state.selectedContractTAT,
          agingValue: this.state.selectedContractAgingValue,
          warranty: this.state.selectedContractWarranty,
          shipMethod: this.state.selectedContractShipMethod,
          contact: this.state.selectedContractPrimaryContact,
          price: this.state.selectedContractRepairPrice===""?
          (this.state.selectedContractTestOnlyPrice===""?
          this.state.selectedContractNTFPrice
          :this.state.selectedContractTestOnlyPrice)
          :this.state.selectedContractRepairPrice,
          currencyTypeName: this.state.selectedContractCurrencyType,
          jobTypeName: this.state.selectedContractJobType,
          corporateEntity: this.state.selectedContractCorporateEntity,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setInputValue("openModal", false)
        newContractID = result.contractID;
        console.log(result.contractID)
        alertService.success("Succesfully saved SLA!");
        for (let element of this.state.bidUnitsList){
          let bidToEnter = this.submitNewBidUnits(element, newContractID, this.state.bidUnitsList.indexOf(element))
          let resultVal = await Promise.all([bidToEnter])
          await this.timeoutPromise(1000)
        }
        alertService.success("All "+(this.state.bidUnitsList.length - this.state.bidsUnitsUploadFailCount).toString()+" entries from the uploaded spreadsheet have been added to the database")
        /*let currentBidList = this.state.bidUnitsList
        let bidToInsert = currentBidList.pop()
        let bidRowIndex = this.state.bidUnitsList.length - 1
        this.setState({
          bidUnitsList: currentBidList
        }, () => {
          this.submitNewBidUnits(bidToInsert, newContractID, bidRowIndex)
        })*/
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      alertService.error(e)
      console.log(e);
    }

    this.setInputValue("buttonDisabled", false)
  }

  timeoutPromise(interval) {
    return new Promise((resolve, reject) => {
      setTimeout(function(){
        resolve("done");
      }, interval);
    });
  };

  async submitNewBidUnits(element, newBidID, bidRowIndex) {
    try {
      let res = await fetch("/submitNewBidUnits", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: element['SKU'],
          clei: element['CLEI7'],
          jobType: element['Job Type'],
          price: '$'+element['Price'].toString().replace("$",""),
          hardwareRevision: element['Hardware Revision']?element['Hardware Revision'].replace("'","''"):"",
          softwareRevision: element['Software Revision']?element['Software Revision'].replace("'","''"):"",
          currencyType: element['Currency Type'],
          TAT: element['TAT'],
          status: "SLA Active",
          alternativeReplacements: element['Alternate Replacement (SKU)']?element['Alternate Replacement (SKU)'].split(", "):[],
          requiredStockLevel: element['Required Stock Level']?element['Required Stock Level']:"",
          restockLevel: element['Restock Level']?element['Restock Level']:"",
          subCoVendor: element['SubCo Vendor']?element['SubCo Vendor']:"",
          bidID: newBidID,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
        alertService.success("Successfully uploaded entry # " + (bidRowIndex+1).toString() + " (spreadsheet row # - " + (bidRowIndex+2).toString() + ")")
      } else if (result && result.success === false) {
        this.setState({
          bidsUnitsUploadFailCount: this.state.bidsUnitsUploadFailCount + 1,
        })
        alertService.error("Unsuccessfully uploaded entry # " + (bidRowIndex+1).toString() + " (spreadsheet row # - " + (bidRowIndex+2).toString() + ") - " + (result.msg))
      }
      return result.success

      /*if (this.state.bidUnitsList.length > 0){
        let currentBidList = this.state.bidUnitsList
        let bidToInsert = currentBidList.pop()
        let newbidRowIndex = this.state.bidUnitsList.length - 1
        this.setState({
          bidUnitsList: currentBidList
        }, () => {
          this.submitNewBidUnits(bidToInsert, newBidID, newbidRowIndex)
        })
      }*/

    } catch (e) {
      console.log(e);
      return false;
    }
  }

  async getContractsWithoutPrices(pageIndex, pageSize, filters) {
    this.setInputValue("loadingContractsTable", true)
    try {
      let res = await fetch("/getContractsWithoutPrices", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pageIndex: pageIndex,
          pageSize: pageSize,
          customerFilter: filters[0].replace("'","''"),
          userFilter: filters[1],
          employeeID: this.state.user.employee_id,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        console.log("Got contracts without prices")
        this._isMounted && this.setState({
          contractsList: result.contracts || [],
          contractsPageCount: Math.ceil(result.total / pageSize),
          contractsListPageSize: pageSize,
        });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue("loadingContractsTable",false)
  }

  setInputValue(property, val) {
    try {
      val = val.trim();
    } catch {}

    this._isMounted && this.setState(
      {
        [property]: val,
      },
      () => {
        if (property === "SKUFilter") {
          this.applyFilter();
        }
        if (property === "contractFilter") {
          this.applyFilter();
        }
        if (property === "selectedContractProductJobType" && val !== "") {
          this.applyHistoricalSKUFilter();
        }
        if (property === "selectedContractProductCustomerFilter" && val !== "") {
          this.applyHistoricalSKUFilter();
        }
      }
    );
  }
  selectContract(index) {
    this._isMounted && this.setState({
      selectedContractIndex:index,
      openModal: true,
      selectedContractID: this.state.contractsList[index].id,
      selectedContractName: this.state.contractsList[index].name,
      selectedContractCustomer: this.state.contractsList[index].customer.name,
      selectedContractCustomerTax: this.state.contractsList[index].tax,
      selectedContractTAT: this.state.contractsList[index].TAT,
      selectedContractAgingValue: this.state.contractsList[index].agingValue,
      selectedContractWarranty: this.state.contractsList[index].warranty,
      selectedContractShipMethod: this.state.contractsList[index].shipmethod,
      selectedContractPrimaryContact: this.state.contractsList[index].contact,
      selectedContractNTFPrice:
        this.state.contractsList[index].jobType.name !== "Repair" &&
        this.state.contractsList[index].jobType.name !== "Test"
          ? this.state.contractsList[index].price.toString().replace('$','')
          : "",
      selectedContractRepairPrice:
        this.state.contractsList[index].jobType.name === "Repair"
          ? this.state.contractsList[index].price.toString().replace('$','')
          : "",
      selectedContractTestOnlyPrice:
        this.state.contractsList[index].jobType.name === "Test"
          ? this.state.contractsList[index].price.toString().replace('$','')
          : "",
      selectedContractJobType: this.state.contractsList[index].jobType.name,
      selectedContractCorporateEntity: this.state.contractsList[index].corporateEntity?this.state.contractsList[index].corporateEntity.name:"",
      selectedContractCurrencyType: this.state.contractsList[index].currencyType
        .name,
    }, () => this.getPrices(0, 10, ["", this.state.selectedContractName]));
  }
  
  preparePricingAdd() {
    this._isMounted && this.setState({
      selectedPricingID: -1,
      selectedPricing: "",
      selectedPricingContract: "",
      selectedPricingSKU: "",
      selectedPricingSKURevision: "",
      selectedPricingJobType: "",
      selectedPricingPrice: "",
      selectedPricingCurrency: "",
      openPricingModal: true,
    });
  }

  selectPricing(index) {
    this._isMounted && this.setState({
      selectedPricingID: this.state.filteredPrices[index].id,
      selectedPricing: this.state.filteredPrices[index],
      selectedPricingContract: this.state.filteredPrices[index].contract,
      selectedPricingSKU: { sku:this.state.filteredPrices[index].revision.product.sku, clei:this.state.filteredPrices[index].revision.product.clei, nsn:this.state.filteredPrices[index].revision.product.nsn},
      selectedPricingSKURevision: this.state.filteredPrices[index].revision,
      selectedPricingJobType: this.state.filteredPrices[index].jobtype,
      selectedPricingPrice: this.state.filteredPrices[index].price.toString().replace("$",""),
      selectedPricingCurrency: this.state.filteredPrices[index].currency,
      openPricingModal: true,
    });
  }

  DownloadPriceList() {
    var sheetData = [
      [
        "SLA",
        "SKU",
        "Hardware Revision",
        "Software Revision",
        "Job Type",
        "Price",
        "Currency",
      ],
    ];
    this.state.filteredPrices.forEach((price) => {
      sheetData.push([
        price.contract.name,
        price.product.sku,
        price.revision.hardware_revision,
        price.revision.software_revision,
        price.jobtype,
        price.price,
        price.currency.name,
      ]);
    });
    var today = new Date();
    var jsonData = {
      workbook:
        "Price List " +
        today.getDate() +
        "-" +
        today.getMonth() +
        "-" +
        today.getFullYear() +
        ".xlsx",
      sheets: [{ name: "Prices", data: sheetData }],
    };
    createAndDownloadWorkbook(jsonData);
  }
  async HandleUploadPriceSheet() {
    if (this.state.PriceSheetToUpload) {
      let pricesFromSheet = await readFileReturnJSON(
        this.state.PriceSheetToUpload,
        "Prices"
      );
      let promises = [];
      pricesFromSheet.forEach((Price) => {
        if (
          Price.Contract &&
          this.state.contractsList.filter(
            (c) => c.name.toUpperCase() === Price.Contract.toUpperCase()
          ).length > 0 &&
          Price.SKU &&
          this.state.productsList.filter(
            (p) => p.sku.toUpperCase() === Price.SKU.toUpperCase()
          ).length > 0 &&
          Price.Price &&
          Price["Job Type"] &&
          this.state.jobsList.filter(
            (j) => j.name.toUpperCase() === Price["Job Type"].toUpperCase()
          ).length > 0 &&
          Price.Currency &&
          this.state.currencyList.filter(
            (cu) => cu.name.toUpperCase() === Price.Currency.toUpperCase()
          ).length > 0
        ) {
          if (Price["Hardware Revision"] === "")
            Price["Hardware Revision"] = "Unspecified";
          if (Price["Software Revision"] === "")
            Price["Software Revision"] = "Unspecified";

          let rev = this.getRev(
            this.state.productsList.filter(
              (p) => p.sku.toUpperCase() === Price.SKU.toUpperCase()
            )[0],
            Price["Hardware Revision"],
            Price["Software Revision"]
          );
          promises.push(
            rev.then((revision) => {
              if (revision) {
                let success = this.savePricingFromObject({
                  id: -1,
                  contract: this.state.contractsList.filter(
                    (c) => c.name.toUpperCase() === Price.Contract.toUpperCase()
                  )[0],
                  sku: this.state.productsList.filter(
                    (p) => p.sku.toUpperCase() === Price.SKU.toUpperCase()
                  )[0],
                  revision: revision,
                  job: this.state.jobsList.filter(
                    (j) =>
                      j.name.toUpperCase() === Price["Job Type"].toUpperCase()
                  )[0],
                  currency: this.state.currencyList.filter(
                    (cu) =>
                      cu.name.toUpperCase() === Price.Currency.toUpperCase()
                  )[0],
                  price: Price.Price,
                });
                return success;
              } else {
                return false;
              }
            })
          );
        }
      });

      Promise.all(promises).then(
        (
          values //This then will happen when all promises have been resolved
        ) => {
          if (values.includes(false) && values.includes(true)) {
            alertService.success(
              "Prices succesfully added, some may have been duplicates and skipped."
            );
          } else if (values.includes(true)) {
            alertService.success("Prices successfully added.");
          } else {
            alertService.warn(
              "No prices were successfully added. They could be all duplicates."
            );
          }
          this.getPrices(0, 10, ["", ""]);
        }
      );
    } else {
      alertService.warn(
        "Please upload a valid price sheet first. You can download a sample file to see the format. The sheet must be named 'Prices'"
      );
    }
  }
  async getRev(sku, hardwareRev, softwareRev) {
    return new Promise((resolve, reject) => {
      if (
        sku.revisions.filter(
          (r) =>
            r.hardware_revision.toUpperCase() === hardwareRev.toUpperCase() &&
            r.software_revision.toUpperCase() === softwareRev.toUpperCase()
        ).length > 0
      ) {
        resolve(
          sku.revisions.filter(
            (r) =>
              r.hardware_revision.toUpperCase() === hardwareRev.toUpperCase() &&
              r.software_revision.toUpperCase() === softwareRev.toUpperCase()
          )[0]
        );
      } else {
        let newRev = this.addRevisionFromObject({
          sku: sku,
          hardwareRev: hardwareRev,
          softwareRev: softwareRev,
        });
        if (newRev) {
          resolve(newRev);
        } else {
          reject("Error adding revision");
        }
      }
    });
  }

  async addRevisionFromObject(revObj) {
    try {
      let res = await fetch("/addRevision", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: revObj.sku,
          hRev: revObj.hardwareRev.replace("'","''"),
          sRev: revObj.softwareRev.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        let rev = {
          id: result.revID,
          product_id: revObj.sku.id,
          hardware_revision: revObj.hardwareRev,
          software_revision: revObj.softwareRev,
        };
        this.state.productsList
          .filter((p) => p.id === revObj.sku.id)[0]
          .revisions.push(rev);
        return rev;
      } else if (result && result.success === false) {
        console.log("Revision Add Failure: " + result.msg);
        return false;
      }
    } catch (e) {
      console.log(e);
      return false;
    }
  }

  async savePricingFromObject(priceObj) {
    try {
      let res = await fetch("/savePricing", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: priceObj.id,
          contract: priceObj.contract,
          sku: priceObj.sku,
          revision: priceObj.revision,
          job: priceObj.job,
          currency: priceObj.currency,
          price: '$'+parseFloat(priceObj.price.replace('$','')).toFixed(2).toString(),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        console.log("Price Add Success");
        return true;
      } else if (result && result.success === false) {
        console.log("Price Add Failure: " + result.msg);
        return false;
      }
    } catch (e) {
      console.log(e);
      return false;
    }
  }
  DownloadSamplePricingFile() {
    var sheetData = [
      [
        "SLA",
        "SKU",
        "Hardware Revision",
        "Software Revision",
        "Job Type",
        "Price",
        "Currency",
      ],
    ];
    var sampleList = [
      {
        sku: "FAKESKU1",
        hardwarerev: "CLEI123",
        softwarerev: "Unspecified",
        contract: "Verizon",
        jobtype: "Repair",
        price: "$25.00",
        currency: "CAD",
      },
      {
        sku: "FAKESKU2",
        hardwarerev: "Unspecified",
        softwarerev: "Unspecified",
        contract: "SLA1",
        jobtype: "Repair",
        price: "$30.00",
        currency: "CAD",
      },
      {
        sku: "FAKESKU2",
        hardwarerev: "R1",
        softwarerev: "Unspecified",
        contract: "SLA1",
        jobtype: "Repair",
        price: "$40.00",
        currency: "CAD",
      },
      {
        sku: "FAKESKU1",
        hardwarerev: "Unspecified",
        softwarerev: "Unspecified",
        contract: "SLA1",
        jobtype: "Test",
        price: "$10.00",
        currency: "CAD",
      },
      {
        sku: "FAKESKU3",
        hardwarerev: "CLEI123",
        softwarerev: "Unspecified",
        contract: "SLA2",
        jobtype: "Repair",
        price: "$100.00",
        currency: "CAD",
      },
    ];
    sampleList.forEach((price) => {
      sheetData.push([
        price.contract,
        price.sku,
        price.hardwarerev,
        price.softwarerev,
        price.jobtype,
        price.price,
        price.currency,
      ]);
    });

    var contractsData = [["Name"]];
    this.state.contractsList.forEach((contract) => {
      contractsData.push([contract.name]);
    });

    var today = new Date();
    var jsonData = {
      workbook:
        "Sample Price List " +
        today.getDate() +
        "-" +
        (today.getMonth() + 1) +
        "-" +
        today.getFullYear() +
        ".xlsx",
      sheets: [
        { name: "Prices", data: sheetData },
        { name: "SLAs", data: contractsData },
      ],
    };
    createAndDownloadWorkbook(jsonData);
  }

  async updatePricingUpload() {
    if (this.state.PriceSheetToUpload) {
      var htmlStr = await readFileReturnHTML(
        this.state.PriceSheetToUpload,
        "Prices"
      );
      htmlStr = "<h2>Upload Preview</h2>" + htmlStr;

      this._isMounted && this.setState({
        pricePreview: htmlStr,
        uploadButtonDisabled: false,
      });
    } else {
      this._isMounted && this.setState({
        pricePreview: "",
      });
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
          <div className="container2">Loading...</div>
        </div>
      );
    }
    return (
      <div className="app">
        <div className="container2">
          <Box flexDirection="column" display="flex" width="100%">
            <Collapsible
              closedContainerClass="box stretch"
              closed={
                <div className="grid2by2">
                  <h2>Active SLAs</h2>

                  <div className="centered">
                    {" "}
                    <i className="fas fa-plus"></i>{" "}
                  </div>
                </div>
              }
              containerClass="transparent box stretch"
              open={
                <>
                  <div>
                    <strong>Filter:</strong>
                    <br />
                    <br />
                    <Box display="flex" flexDirection="row">
                      <Box>
                        <TextBox
                          name="filter1"
                          type="text"
                          label="Customer Name"
                          value={this.state.filter1 ? this.state.filter1 : ""}
                          onChange={this.handleInputChange}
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
                              checked={this.state.filter2}
                              name="filter2"
                            />
                          }
                          label={"Assigned to me"}
                        />
                      </Box>
                    </Box>
                    <h3>SLAs:</h3>
                    <TableControlled
                      columns={this.state.contractColumns}
                      data={this.state.contractsList}
                      fetchData={(pageIndex, pageSize, filters) =>
                        this.getContractsWithoutPrices(pageIndex, pageSize, filters)
                      }
                      pageSize={this.state.contractsListPageSize}
                      pageCount={this.state.contractsPageCount}
                      filters={["", ""]}
                      loading={this.state.loadingContractsTable}
                      getRowProps={(row) => ({
                        className: "clickable",
                        onClick: () => {
                          this.selectContract(row.index);
                        },
                      })}
                    />
                  </div>
                </>
              }
            />
            <Collapsible
              closedContainerClass="box stretch"
              closed={
                <div className="grid2by2">
                  <h2>Jobs</h2>

                  <div className="centered">
                    {" "}
                    <i className="fas fa-plus"></i>{" "}
                  </div>
                </div>
              }
              containerClass="transparent box stretch"
              open={
                <>
                  <div>
                    <h3>Jobs:</h3>
                    <ul className="list">
                      {this.state.jobsList.slice(0, 300).map((item, index) => {
                        return (
                          <li className="listItem" key={index}>
                            Name: {item.name} <br /> Pricing Count: {item.count}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <Can
                    role={UserStore.permissions}
                    perform="jobs:edit"
                    yes={() => (
                      <div>
                        <h3>Add a Job Type:</h3>
                        Name:
                        <InputField
                          type="text"
                          placeholder="Job Type Name"
                          value={this.state.addJobName}
                          onChange={(val) => this._isMounted && this.setState({ addJobName: val })}
                          onKeyDown={(e) => {}}
                        />
                        Route Name:
                        <DropdownList
                          containerClassName="dropdown-list"
                          data={this.state.routeList.map((route) => {
                            return route.name;
                          })}
                          value={this.state.addJobRouteName}
                          onChange={(val) =>
                            this._isMounted && this.setState({ addJobRouteName: val })
                          }
                        />
                        <SubmitButton
                          text="Add"
                          disabled={this.state.buttonDisabled}
                          onClick={() => {
                            this.addJob();
                          }}
                        />{" "}
                        <h3>Delete a Job Type:</h3>
                        <DropdownList
                          containerClassName="dropdown-list"
                          data={this.state.jobsList.map((job) => {
                            return job.name;
                          })}
                          value={
                            this.state.selectedJobToDelete
                              ? this.state.selectedJobToDelete
                              : ""
                          }
                          textField="name"
                          onChange={(val) =>
                            this._isMounted && this.setState({ selectedJobToDelete: val })
                          }
                        />
                        <SubmitButton
                          text="Delete"
                          disabled={this.state.buttonDisabled}
                          onClick={() => {
                            this.deleteJob();
                          }}
                        />{" "}
                      </div>
                    )}
                    no={() => {
                      return null;
                    }}
                  />
                </>
              }
            />
            <Collapsible
              closedContainerClass="box stretch"
              closed={
                <div className="grid2by2">
                  <h2>Pricing</h2>

                  <div className="centered">
                    {" "}
                    <i className="fas fa-plus"></i>{" "}
                  </div>
                </div>
              }
              containerClass="transparent box stretch"
              open={
                <>
                  <div>
                    <h3>Pricing List:</h3>
                    <div className="box">
                      Filters:
                      <div className="grid1row">
                        <div className="grid2by2">
                          <div>SKU:</div>
                          <div>SLA:</div>
                          <InputField
                            type="text"
                            placeholder="SKU"
                            value={this.state.SKUFilter ? this.state.SKUFilter : ""}
                            onChange={(val) => {
                              this.setInputValue("SKUFilter", val);
                            }}
                            onKeyDown={(e) => {}}
                          />
                          <DropdownList
                            className="medium"
                            data={
                              this.state.contractsList
                                ? this.state.contractsList.concat({ name: "none" })
                                : [{ name: "none" }]
                            }
                            textField="name"
                            value={
                              this.state.contractFilter
                                ? this.state.contractFilter
                                : "none"
                            }
                            onChange={(val) => {
                              this.setInputValue("contractFilter", val.name);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <SubmitButton
                      text="Download Price List as Excel"
                      disabled={this.state.buttonDisabled}
                      onClick={() => {
                        this.DownloadPriceList();
                      }}
                    />
                    <TableControlled
                      columns={this.state.pricingColumns}
                      data={this.state.filteredPrices}
                      fetchData={(pageIndex, pageSize, filters) =>
                        this.getPrices(pageIndex, pageSize, filters)
                      }
                      pageCount={this.state.pricesPageCount}
                      pageSize={this.state.pricesPageSize}
                      filters={[this.state.SKUFilter, this.state.contractFilter]}
                      loading={this.state.loadingContractsTable}
                      getRowProps={(row) => {
                        if (row.original.revision?row.original.revision.subCoPrice:null){
                          let price = parseFloat(row.original.price.replace("$",""))
                          let subCoPrice = parseFloat(row.original.revision.subCoPrice.replace("$",""))
                          if (price <= 1.3*subCoPrice && price >= 0.7*subCoPrice ){
                            return({
                              className: "red",
                              onClick: () => {
                                this.selectPricing(row.index)
                              },
                            })
                          } else {
                            return ({
                              className: "clickable",
                              onClick: () => {
                                this.selectPricing(row.index)
                              },
                            })
                          } 
                        } else {
                          return ({
                            className: "clickable",
                            onClick: () => {
                              this.selectPricing(row.index)
                            },
                          })
                        }
                      }}
                    />
                  </div>
                </>
              }
            />
          </Box>
          <PopUp
            openStateVariable={this.state.openModal}
            onCloseFunction={() => {
              this.setInputValue("openModal",false)
            }}
            largeScreen={this.state.largeScreen}
            dialogContent={
              <Box display="flex" flexDirection="column">
                <Can
                  role={UserStore.permissions}
                  perform="contracts:edit"
                  yes={() => (
                    <div className="stretch">
                      <Box
                        display="flex"
                        flexDirection="row"
                        justifyContent="space-around"
                      >
                        <Box p={2} display="flex" flexDirection="column">
                          <h2>SLA Name:</h2>
                          {this.state.selectedContractName
                            ? this.state.selectedContractName
                            : ""}
                        </Box>
                        <Box p={2} display="flex" flexDirection="column">
                          <h3>Customer Name: </h3><a className="customerLink" onClick={() => this.goToCustomer()}>{this.state.selectedContractCustomer}</a>
                        </Box>
                      </Box>

                      <Box
                        display="flex"
                        flexDirection="row"
                        justifyContent="space-around"
                        flexWrap="wrap"
                      >
                        <Box p={2}>
                          <TextBox
                            required
                            label="Default Turn Around Time (in days)"
                            type="text"
                            value={this.state.selectedContractTAT}
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setInputValue(
                                "selectedContractTAT",
                                value
                              );
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            required
                            label="Aging Value (in days)"
                            type="number"
                            value={this.state.selectedContractAgingValue}
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setInputValue(
                                "selectedContractAgingValue",
                                value
                              );
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            required
                            label="Default Repair Price"
                            type="text"
                            value={
                              this.state.selectedContractRepairPrice !== ""
                                ? this.state.selectedContractRepairPrice
                                : ""
                            }
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setInputValue(
                                "selectedContractRepairPrice",
                                value
                              );
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            required
                            label="Default No Trouble Found Price"
                            type="text"
                            value={
                              this.state.selectedContractNTFPrice !== ""
                                ? this.state.selectedContractNTFPrice
                                : ""
                            }
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setInputValue(
                                "selectedContractNTFPrice",
                                value
                              );
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            required
                            label="Default Test Only Price"
                            type="text"
                            value={
                              this.state.selectedContractTestOnlyPrice !==
                              ""
                                ? this.state.selectedContractTestOnlyPrice
                                : ""
                            }
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setInputValue(
                                "selectedContractTestOnlyPrice",
                                value
                              );
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            label="Warranty Period"
                            type="text"
                            value={
                              this.state.selectedContractWarranty !== "" &&
                              this.state.selectedContractWarranty
                                ? this.state.selectedContractWarranty
                                : ""
                            }
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setInputValue(
                                "selectedContractWarranty",
                                value
                              );
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <span>Corporate Entity*:</span>
                          <DropdownList
                            value={this.state.selectedContractCorporateEntity}
                            data={this.state.allCorporateEntities.map((entity) => {
                              return entity.name;
                            })}
                            onChange={(val) => {
                              this.setInputValue(
                                "selectedContractCorporateEntity",
                                val
                              );
                            }}
                          />
                        </Box>
                        <Box p={2}>
                          <span>Default Job Type*:</span>
                          <DropdownList
                            value={this.state.selectedContractJobType}
                            data={this.state.jobsList.map((job) => {
                              return job.name;
                            })}
                            onChange={(val) => {
                              this.setInputValue(
                                "selectedContractJobType",
                                val
                              );
                            }}
                          />
                        </Box>
                        <Box p={2}>
                          <span>Default Currency Type*:</span>
                          <DropdownList
                            value={this.state.selectedContractCurrencyType}
                            data={this.state.currencyList.map(
                              (currency) => {
                                return currency.name;
                              }
                            )}
                            onChange={(val) =>
                              this.setInputValue(
                                "selectedContractCurrencyType",
                                val
                              )
                            }
                          />
                        </Box>
                      </Box>
                    </div>
                  )}
                  no={() => (
                    <div className="stretch">
                      <Box
                        display="flex"
                        flexDirection="row"
                        justifyContent="space-around"
                      >
                        <Box p={2} display="flex" flexDirection="column">
                          <h2>SLA Name:</h2>
                          {this.state.selectedContractName}
                        </Box>
                        <Box p={2} display="flex" flexDirection="column">
                          <h3>Customer Name: </h3><a className="customerLink" onClick={() => this.goToCustomer()}>{this.state.selectedContractCustomer}</a>
                        </Box>
                      </Box>
                      <Box
                        display="flex"
                        flexDirection="row"
                        justifyContent="space-around"
                        flexWrap="wrap"
                      >
                        <Box p={2}>
                          <TextBox
                            disabled={true}
                            label="Default Turn Around Time (in days)"
                            type="text"
                            value={
                              this.state.selectedContractTAT !== -1 &&
                              this.state.selectedContractTAT
                                ? this.state.selectedContractTAT
                                : null
                            }
                            onChange={(event) => {
                              const { value } = event.target;
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            disabled={true}
                            label="Aging Value (in days)"
                            type="number"
                            value={
                              this.state.selectedContractAgingValue
                            }
                            onChange={(event) => {
                              const { value } = event.target;
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            disabled={true}
                            label="Default Repair Price"
                            type="text"
                            value={
                              this.state.selectedContractRepairPrice !== ""
                                ? '$'+parseFloat(this.state.selectedContractRepairPrice.replace('$','')).toFixed(2).toString()
                                : ""
                            }
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setInputValue(
                                "selectedContractRepairPrice",
                                value.replace('$','')
                              );
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            disabled={true}
                            label="Default No Trouble Found Price"
                            type="text"
                            value={
                              this.state.selectedContractNTFPrice !== ""
                                ? '$'+parseFloat(this.state.selectedContractNTFPrice.replace('$','')).toFixed(2).toString()
                                : ""
                            }
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setInputValue(
                                "selectedContractNTFPrice",
                                value.replace('$','')
                              );
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            disabled={true}
                            label="Default Test Only Price"
                            type="text"
                            value={
                              this.state.selectedContractTestOnlyPrice !==
                              ""
                                ? '$'+parseFloat(this.state.selectedContractTestOnlyPrice.replace('$','')).toFixed(2).toString()
                                : ""
                            }
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setInputValue(
                                "selectedContractTestOnlyPrice",
                                value.replace('$','')
                              );
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <TextBox
                            disabled={true}
                            label="Warranty Period"
                            type="text"
                            value={
                              this.state.selectedContractWarranty !== "" &&
                              this.state.selectedContractWarranty
                                ? this.state.selectedContractWarranty.toString()
                                : ""
                            }
                            onChange={(event) => {
                              const { value } = event.target;
                              this.setInputValue(
                                "selectedContractWarranty",
                                value
                              );
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        <Box p={2}>
                          <span>Corporate Entity:</span>
                          <DropdownList
                            disabled={true}
                            value={this.state.selectedContractCorporateEntity}
                            data={this.state.allCorporateEntities.map((entity) => {
                              return entity.name;
                            })}
                            onChange={(val) => {
                              this.setInputValue(
                                "selectedContractCorporateEntity",
                                val
                              );
                            }}
                          />
                        </Box>
                        <Box p={2}>
                          <span>Default Job Type:</span>
                          <DropdownList
                            disabled={true}
                            value={this.state.selectedContractJobType}
                            data={this.state.jobsList.map((job) => {
                              return job.name;
                            })}
                            onChange={(val) => {
                              this.setInputValue(
                                "selectedContractJobType",
                                val
                              );
                            }}
                          />
                        </Box>
                        <Box p={2}>
                          <span>Default Currency Type:</span>
                          <DropdownList
                            disabled={true}
                            value={this.state.selectedContractCurrencyType}
                            data={this.state.currencyList.map(
                              (currency) => {
                                return currency.name;
                              }
                            )}
                            onChange={(val) =>
                              this.setInputValue(
                                "selectedContractCurrencyType",
                                val
                              )
                            }
                          />
                        </Box>
                      </Box>
                    </div>
                  )}
                />
                {this.state.largeScreen ? (
                  <Box
                    display="flex"
                    flexDirection={
                      this.state.largeScreen ? "row" : "column"
                    }
                    justifyContent="space-between"
                  >
                    <h3>Products / SKUs:</h3>

                    <Box p={2} display="flex" flexDirection="row" justifyContent="space-around">
                      <h5>SKU Filter:</h5>
                      <Box width={200}>
                        <DropdownList
                          filter
                          data={this.state.allSKUs.map((item) => {return item.sku})}
                          value={this.state.selectedContractPriceSKUFilter}
                          onChange={(val) => {
                            this.setState({
                              selectedContractPriceSKUFilter: val
                            }, () => this.getPrices(0, 10, [this.state.selectedContractPriceSKUFilter, this.state.selectedContractName]))
                          }}
                        />
                      </Box>
                    </Box>
                    
                    <SubmitButton
                      text="SLA Completed"
                      onClick={() => {
                        this.contractCompleted();
                        this.getContractsWithoutPrices(0, 10, ["", this.state.filter2]);
                        this.setInputValue("openModal", false);
                      }}
                    />
                    {/*<SubmitButton
                      text="Add Row"
                      onClick={() => {
                        this.setInputValue("showAddNewSKUPopUp", true);
                      }}
                    />*/}
                  </Box>
                ) : (
                  <Box
                    display="flex"
                    flexDirection={
                      this.state.largeScreen ? "row" : "column"
                    }
                    justifyContent="space-between"
                  >
                    <SubmitButton
                      text="SLA Completed"
                      onClick={() => {
                        this.setInputValue("showBidLostPopUp", true);
                      }}
                    />
                    {/*<SubmitButton
                      text="Add Row"
                      onClick={() => {
                        this.setInputValue("showAddNewSKUPopUp", true);
                      }}
                    />*/}
                    <h3>Products / SKUs:</h3>
                  </Box>
                )}

                <br />                
                <SubmitButton
                  text="Download Data"
                  disabled={this.state.buttonDisabled}
                  onClick={() => {
                    this.DownloadContractAsExcel();
                  }}
                />
                <TableControlled
                  deleteFunction={
                    this.removeProductFromContractConfirmation
                  }
                  pageSize={this.state.selectedContractPricesPageSize}
                  columns={this.state.contractTableColumns}
                  data={
                    this.state.selectedContractPrices ? this.state.selectedContractPrices : []
                  }
                  getRowProps={(row) => ({
                    className: "clickable",
                    onClick: () => {
                      this.updateContractRow(row.index);
                      this.setInputValue("showContractRowPopUp", true);
                    },
                  })}

                  fetchData={(pageIndex, pageSize, filters) =>
                    this.getPrices(pageIndex, pageSize, filters)
                  }
                  pageCount={this.state.selectedContractPricesPageCount}
                  filters={["", this.state.selectedContractName]}
                  loading={this.state.loadingSelectedContractPricesTable}
                />

                <Box>
                  <Can
                    role={UserStore.permissions}
                    perform="contracts:edit"
                    yes={() => (
                      <>
                        <SubmitButton
                          text="Save"
                          disabled={this.state.buttonDisabled}
                          onClick={() => {
                            this.saveContract();
                            this.getContractsWithoutPrices(0, 10, ["", this.state.filter2]);
                            this.closeContract();
                          }}
                        />
                        {this.state.selectedContractID === -1 ? (
                          ""
                        ) : (
                          <SubmitButton
                            text="Delete"
                            disabled={this.state.buttonDisabled}
                            onClick={() => {
                              this.deleteContract();
                              this.closeContract();
                              this.getContractsWithoutPrices(0, 10, ["", this.state.filter2]);
                            }}
                          />
                        )}
                      </>
                    )}
                    no={() => {
                      return null;
                    }}
                  />
                  <SubmitButton
                    text="Close"
                    disabled={this.state.buttonDisabled}
                    onClick={() => {
                      this.closeContract();
                    }}
                  />
                </Box>
              </Box>
            }
          />
          <PopUp
            openStateVariable={this.state.bidUploadingInProgress}
            disableDefaultPopupExit={true}
            onCloseFunction={() => {
              this.setInputValue("bidUploadingInProgress",false)
            }}
            largeScreen={this.state.largeScreen}
            dialogContent={
              <Box
                justifyContent="space-between"
                display="flex"
                flexDirection="row"
              >
                <Box>
                  <CircularProgressWithLabel
                    color="secondary"
                    size={160}
                    value={this.state.bidLoadingProgressValue}
                  />
                </Box>
                <Box p={8}>
                  <SubmitButton
                    onClick={() => {
                      this.state.bidsSheetWorker.terminate();
                      this.setInputValue("bidUploadingInProgress", false);
                      this.setInputValue("bidsOkay", false);
                      this.setInputValue("bidLoadingProgressValue", 0);
                    }}
                    text="Cancel Upload"
                  />
                </Box>
              </Box>
            }
          />
          <PopUp
            openStateVariable={this.state.existingUnitInContractPopUp}
            onCloseFunction={() => {
              this.setInputValue("existingUnitInContractPopUp",false)
            }}
            largeScreen={this.state.largeScreen}
            dialogContent={
              <>
                <Box p={2}>
                  <strong>
                    The following row / SKU already exists in the SLA:
                  </strong>
                </Box>
                <Box p={2}>
                  <span>
                    SKU - {this.state.existingUnit["SKU"]}, CLEI -{" "}
                    {this.state.existingUnit["CLEI"]}, Job Type -{" "}
                    {this.state.existingUnit["Job Type"]}
                  </span>
                </Box>
                <Box p={2}>
                  <strong>
                    Do you want to ignore this row and continue with the
                    rest or stop the submission process entirely?
                  </strong>
                </Box>
                <Box p={2}>
                  <SubmitButton
                    text="STOP"
                    onClick={() => {
                      this.setInputValue("continueUpload", false);
                      this.setInputValue(
                        "existingUnitInContractPopUp",
                        false
                      );
                      this.setInputValue("awaitingUserInput", false);
                      this.setInputValue("bidUploadingInProgress", false);
                    }}
                  />
                </Box>
                <Box p={2}>
                  <SubmitButton
                    text="CONTINUE"
                    onClick={() => {
                      this.setInputValue("continueUpload", true);
                      this.setInputValue(
                        "existingUnitInContractPopUp",
                        false
                      );
                      this.setInputValue("awaitingUserInput", false);
                      this.setInputValue("bidUploadingInProgress", true);
                    }}
                  />
                </Box>
              </>
            }
          />

          <PopUp
            openStateVariable={this.state.openDeleteProductConfirmPopup}
            onCloseFunction={() => {
              this.setInputValue("openDeleteProductConfirmPopup", false);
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
                        this.setInputValue(
                          "openDeleteProductConfirmPopup",
                          false
                        );
                        this.removeThisProductFromContract();
                      }}
                    />
                  </Tooltip>
                </Box>
                <Box p={2}>
                  <Tooltip disableFocusListener title="NO">
                    <CancelIcon
                      fontSize="large"
                      onClick={() => {
                        this.setInputValue(
                          "openDeleteProductConfirmPopup",
                          false
                        );
                      }}
                    />
                  </Tooltip>
                </Box>
              </>
            }
          />
          <PopUp
            openStateVariable={this.state.showAddNewSKUPopUp}
            onCloseFunction={() => {
              this.setInputValue("showAddNewSKUPopUp",false)
            }}
            title="Search and select a SKU:"
            largeScreen={this.state.largeScreen}
            dialogContent={
              <>
                <Box p={4} width={200}>
                  <DropdownList
                    filter
                    allowCreate="onFilter"
                    onCreate={(sku) => {
                      this.handleSKUCreate(sku);
                    }}
                    data={this.state.allSKUs.map((item) => {
                      return item.sku;
                    })}
                    value={this.state.selectedContractNewSKU.sku}
                    onChange={(val) =>
                      this.setInputValue(
                        "selectedContractNewSKU",
                        this.state.allSKUs[
                          this.state.allSKUs
                            .map((item) => {
                              return item.sku;
                            })
                            .indexOf(val)
                        ]
                      )
                    }
                  />
                </Box>

                <SubmitButton
                  text="Select SKU"
                  onClick={() => {
                    this.setInputValue("showAddNewSKUPopUp", false);
                    this.setInputValue("openModal", false);
                    this.setInputValue("showContractRowPopUp", true);
                  }}
                />
              </>
            }
          />

          <PopUp
            openStateVariable={this.state.showContractRowPopUp}
            onCloseFunction={() => {
              this.setInputValue("showContractRowPopUp", false);
            }}
            largeScreen={this.state.largeScreen}
            dialogContent={
              <Box display="flex" flexDirection="column">
                <Box
                  display="flex"
                  flexDirection="row"
                  justifyContent="space-around"
                  flexWrap="wrap"
                >
                  <Box p={2} display="flex" flexDirection="column">
                    <h3>Customer Name: </h3><a className="customerLink" onClick={() => this.goToCustomer()}>{this.state.selectedContractCustomer}</a>
                  </Box>
                  <Box p={2} display="flex" flexDirection="column">
                    <h3>Bid Name: </h3>
                    {this.state.selectedContractName}
                  </Box>
                  <Box p={2} display="flex" flexDirection="column">
                    <h3>Status: </h3>
                    {this.state.selectedContractProductStatus}
                  </Box>
                  <Box p={2} display="flex" flexDirection="column">
                    <h3>SKU / CLEI / NATO Stock Number: </h3>
                    {this.state.selectedContractProductSKU!==""?this.state.selectedContractProductSKU:
                    (this.state.selectedContractProductCLEI!==""?this.state.selectedContractProductCLEI:
                    (this.state.selectedContractProductNSN!==""?this.state.selectedContractProductNSN:""))}
                  </Box>
                  <Box p={2} display="flex" flexDirection="column">
                    <h3>Platform: </h3>
                    {this.state.selectedContractProductPlatform}
                  </Box>
                </Box>
                <Box
                  display="flex"
                  flexDirection="row"
                  justifyContent="space-around"
                  flexWrap="wrap"
                >
                  <Box p={2}>
                    <TextBox
                      required
                      label="Turn Around Time (in days)"
                      type="number"
                      value={this.state.selectedContractProductTAT}
                      onChange={(event) => {
                        const { value } = event.target;
                        this.setInputValue(
                          "selectedContractProductTAT",
                          value
                        );
                      }}
                      onKeyDown={(e) => {}}
                    />
                  </Box>
                  <Box p={2}>
                    <TextBox
                      required
                      label="Price"
                      type="text"
                      value={
                        this.state.selectedContractProductPrice !== ""
                          ? '$'+this.state.selectedContractProductPrice.toString()
                          : ""
                      }
                      onChange={(event) => {
                        const { value } = event.target;
                        this.setInputValue(
                          "selectedContractProductPrice",
                          value.replace('$','')
                        );
                      }}
                      onKeyDown={(e) => {}}
                    />
                  </Box>
                  <Box p={2} width={200}>
                    <span>Currency Type:</span>
                    <DropdownList
                      value={this.state.selectedContractProductCurrencyType}
                      data={this.state.currencyList.map((currency) => {
                        return currency.name;
                      })}
                      onChange={(val) =>
                        this.setInputValue(
                          "selectedContractProductCurrencyType",
                          val
                        )
                      }
                    />
                  </Box>
                  <Box p={2}>
                    <TextBox
                      required
                      label="Hardware Revision"
                      type="text"
                      value={
                        this.state
                          .selectedContractProductHardwareRevision !== ""
                          ? this.state
                              .selectedContractProductHardwareRevision
                          : ""
                      }
                      onChange={(event) => {
                        const { value } = event.target;
                        this.setInputValue(
                          "selectedContractProductHardwareRevision",
                          value
                        );
                      }}
                      onKeyDown={(e) => {}}
                    />
                  </Box>
                  <Box p={2}>
                    <TextBox
                      required
                      label="Software Revision"
                      type="text"
                      value={
                        this.state
                          .selectedContractProductSoftwareRevision !== ""
                          ? this.state
                              .selectedContractProductSoftwareRevision
                          : ""
                      }
                      onChange={(event) => {
                        const { value } = event.target;
                        this.setInputValue(
                          "selectedContractProductSoftwareRevision",
                          value
                        );
                      }}
                      onKeyDown={(e) => {}}
                    />
                  </Box>
                  <Box p={2} display="flex" flexDirection="column">
                    <Box><span>Alternative Replacements:</span></Box>
                    <Box width={200}>
                      <Multiselect
                        busySpinner={<span className="fas fa-sync fa-spin" />}
                        filter
                        data={this.state.allSKUs.map((item) => {return item.sku})}
                        defaultValue={this.state.selectedContractProductAlternatives}
                        onChange={value => this.setState({selectedContractProductAlternatives: value})}
                      />
                    </Box>
                  </Box>
                    <Box p={2} display="flex" flexDirection="column">
                      <Box width={200}>
                        <TextBox
                          label="Required Stock Level"
                          type="number"
                          value={this.state.selectedContractProductRequiredStockLevel !== null?this.state.selectedContractProductRequiredStockLevel:undefined}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("selectedContractProductRequiredStockLevel", value);
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                    </Box>
                    <Box p={2} display="flex" flexDirection="column">
                      <TextBox
                        label="Restock Level"
                        type="number"
                        value={this.state.selectedContractProductRestockLevel !== null?this.state.selectedContractProductRestockLevel:undefined}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedContractProductRestockLevel", value);
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                  <Box
                    p={1}
                    display="flex"
                    flexDirection={
                      this.state.largeScreen ? "row" : "column"
                    }
                  >
                    <Box p={2} width={200}>
                      <span>Enablement Status: </span>
                    </Box>
                    <Box
                      width={200}
                      p={1}
                      display="flex"
                      flexDirection="column"
                    >
                      <span>
                        {this.state
                          .selectedContractProductEnablementStatusOttawa !==
                        ""
                          ? this.state.selectedContractProductEnablementStatusOttawa.split(
                              " - "
                            )[0]
                          : "Ottawa"}
                        :
                      </span>
                      <DropdownList
                        value={
                          this.state
                            .selectedContractProductEnablementStatusOttawa !==
                          ""
                            ? this.state.selectedContractProductEnablementStatusOttawa.split(
                                " - "
                              )[1]
                            : ""
                        }
                        data={this.state.allEnabledStatuses}
                        onChange={(val) =>
                          this.setInputValue(
                            "selectedContractProductEnablementStatusOttawa",
                            this.state
                              .selectedContractProductEnablementStatusOttawa !==
                              ""
                              ? this.state.selectedContractProductEnablementStatusOttawa.split(
                                  " - "
                                )[0]
                              : "Ottawa" + " - " + val
                          )
                        }
                      />
                    </Box>
                    <Box
                      width={200}
                      p={1}
                      display="flex"
                      flexDirection="column"
                    >
                      <span>
                        {this.state
                          .selectedContractProductEnablementStatusDallas !==
                        ""
                          ? this.state.selectedContractProductEnablementStatusDallas.split(
                              " - "
                            )[0]
                          : "Dallas"}
                        :
                      </span>
                      <DropdownList
                        value={
                          this.state
                            .selectedContractProductEnablementStatusDallas !==
                          ""
                            ? this.state.selectedContractProductEnablementStatusDallas.split(
                                " - "
                              )[1]
                            : ""
                        }
                        data={this.state.allEnabledStatuses}
                        onChange={(val) =>
                          this.setInputValue(
                            "selectedContractProductEnablementStatusDallas",
                            this.state
                              .selectedContractProductEnablementStatusDallas !==
                              ""
                              ? this.state.selectedContractProductEnablementStatusDallas.split(
                                  " - "
                                )[0]
                              : "Dallas" + " - " + val
                          )
                        }
                      />
                    </Box>
                  </Box>
                </Box>
                <Box
                  display="flex"
                  flexDirection="row"
                  justifyContent="space-around"
                  flexWrap="wrap"
                >
                  <Box p={2} marginTop={2}>
                    <h3>Historical SKU Price Search Filters:</h3>
                  </Box>
                  <Box p={2} width={200}>
                    <span>Job Type:</span>
                    <DropdownList
                      value={this.state.selectedContractProductJobType}
                      data={this.state.jobsList.map((job) => {
                        return job.name;
                      })}
                      onChange={(val) =>
                        this.setInputValue(
                          "selectedContractProductJobType",
                          val
                        )
                      }
                    />
                  </Box>
                  <Box p={2} width={200}>
                    <span>Customer Names:</span>
                    <DropdownList
                      value={
                        this.state.selectedContractProductCustomerFilter ===
                        ""
                          ? this.state.customersList[0]
                          : this.state.selectedContractProductCustomerFilter
                      }
                      data={this.state.customersList}
                      onChange={(val) =>
                        this.setInputValue(
                          "selectedContractProductCustomerFilter",
                          val
                        )
                      }
                    />
                  </Box>
                </Box>

                <h4>Select a historical price for this SKU:</h4>
                <TableControlled
                  columns={this.state.SKUcolumns}
                  data={this.state.historicalPricesForSKU}
                  fetchData={(pageIndex, pageSize, filters) => {
                    this.getHistoricalPricesForSKU(
                      pageIndex,
                      pageSize,
                      filters
                    );
                  }}
                  pageSize={this.state.pageSize}
                  pageCount={this.state.pageCount}
                  filters={[
                    this.state.contractsList[
                      this.state.selectedContractIndex
                    ]
                      ? this.state.contractsList[
                        this.state.selectedContractIndex
                      ].productRevisions? (this.state.contractsList[
                          this.state.selectedContractIndex
                        ].productRevisions[
                          this.state.selectedContractProductIndex
                        ]
                        ? this.state.contractsList[
                            this.state.selectedContractIndex
                          ].productRevisions[
                            this.state.selectedContractProductIndex
                          ].productRevision.productRevisionDetails.sku
                        : this.state.selectedContractNewSKU.sku):""
                      : "",
                    this.state.selectedContractProductCustomerFilter,
                    this.state.selectedContractProductJobType,
                  ]}
                  loading={this.state.loadingHistoricalSKUTable}
                  getRowProps={(row) => ({
                    className: "clickable",
                    onClick: () => {
                      this._isMounted && this.setState({
                        selectedPriceForSKU: this.state
                            .historicalPricesForSKU[row.index].price.toString().replace('$',''),
                        openPriceSelectedPopUp: true,
                      });
                    },
                  })}
                />

                <SubmitButton
                  text="Save"
                  disabled={false}
                  onClick={() => {
                    this.saveBidRowUpdates();
                    this.closeContractRow();
                  }}
                />

                <SubmitButton
                  text="Save and Return"
                  disabled={false}
                  onClick={() => {
                    this.saveBidRowUpdates();
                    this.getContractsWithoutPrices(0, 10, ["", this.state.filter2]);
                    this.closeContractRow();
                    this.closeContract();
                  }}
                />

                <SubmitButton
                  text="Close"
                  disabled={false}
                  onClick={() => {
                    this.closeContractRow();
                  }}
                />
              </Box>
            }
          />
          <PopUp
            openStateVariable={this.state.openPriceSelectedPopUp}
            onCloseFunction={() => {
              this.setInputValue("openPriceSelectedPopUp",false)
            }}
            title="Use Selected Price:"
            largeScreen={this.state.largeScreen}
            dialogContent={
              <>
                <Box p={2}>
                  <SubmitButton
                    text="Apply price to this row only and save"
                    onClick={() => {
                      this.setInputValue(
                        "selectedContractProductPrice",
                        this.state.selectedPriceForSKU.replace('$','')
                      );
                      this.setInputValue("openPriceSelectedPopUp", false);
                      this.saveBidRowUpdates();
                      this.closeContractRow();
                      this.closeContract();
                    }}
                  />
                </Box>
                <Box p={2}>
                  <SubmitButton
                    text="Apply to all rows in the bid for the selected Job Type"
                    onClick={() => {
                      this.setInputValue("openPriceSelectedPopUp", false);
                      this.newPriceForAllBidRows();
                      this.closeContractRow();
                      this.closeContract();
                    }}
                  />
                </Box>
                <Box p={2}>
                  <SubmitButton
                    text="Apply to all members of this SKU family within this bid."
                    onClick={() => {
                      this.setInputValue("openPriceSelectedPopUp", false);
                      this.newPriceForSKUFamily();
                      this.closeContractRow();
                      this.closeContract();
                    }}
                  />
                </Box>
              </>
            }
          />

          <PopUp
            openStateVariable={this.state.openPricingModal}
            onCloseFunction={() => {
              this.setInputValue("openPricingModal",false)
            }}
            largeScreen={this.state.largeScreen}
            dialogContent={
              <Box display="flex" flexDirection="column">
                <Can
                  role={UserStore.permissions}
                  perform="prices:edit"
                  yes={() => (
                    <div>
                      {this.state.selectedPricing === ""?<h2>Add Pricing</h2>:<h2>Edit Pricing</h2>}
                      SLA:
                      <DropdownList
                        filter
                        data={this.state.contractsList}
                        textField="name"
                        value={this.state.selectedPricingContract}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingContract: val })
                        }
                      />
                      <br />
                      SKU:
                      <DropdownList
                        filter
                        data={this.state.allSKUs.map(item => {return item.sku})}
                        value={this.state.selectedPricingSKU?this.state.selectedPricingSKU.sku:""}
                        minLength={3}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingSKU: this.state.allSKUs.filter(sku => sku.sku = val) })
                        }
                      />
                      <br />
                      CLEI:
                      <DropdownList
                        filter
                        data={this.state.allSKUs.filter(item => (item.clei!=="Unspecified" && item.clei)).map(item => {return item.clei})}
                        value={this.state.selectedPricingSKU?this.state.selectedPricingSKU.clei:""}
                        minLength={3}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingSKU: this.state.allSKUs.filter(sku => sku.clei = val) })
                        }
                      />
                      <br />
                      NSN:
                      <DropdownList
                        filter
                        data={this.state.allSKUs.filter(item => item.nsn).map(item => {return item.nsn})}
                        value={this.state.selectedPricingSKU?this.state.selectedPricingSKU.nsn:""}
                        minLength={3}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingSKU: this.state.allSKUs.filter(sku => sku.nsn = val) })
                        }
                      />
                      <br />
                      Hardware/Software Revision (if applicable):
                      <DropdownList
                        filter
                        data={[this.state.selectedPricingSKURevision]}
                        textField={(item) =>
                          item.hardware_revision +
                          "/" +
                          item.software_revision
                        }
                        placeholder="hardware revision/software revision"
                        value={this.state.selectedPricingSKURevision}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingSKURevision: val })
                        }
                      />
                      <br />
                      Job Type:
                      <DropdownList
                        filter
                        data={this.state.jobsList.map((job) => {
                          return job.name;
                        })}
                        textField="name"
                        value={this.state.selectedPricingJobType}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingJobType: val })
                        }
                      />
                      <br />
                      Currency Type:
                      <DropdownList
                        filter
                        data={this.state.currencyList.map((currency) => {
                          return currency.name;
                        })}
                        textField="name"
                        value={this.state.selectedPricingCurrency}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingCurrency: val })
                        }
                      />
                      <br />
                      Price:
                      <InputField
                        type="number"
                        placeholder={
                          "Price (" +
                          (this.selectedPricingCurrency
                            ? this.selectedPricingCurrency.name
                            : "currency") +
                          ")"
                        }
                        value={this.state.selectedPricingPrice}
                        onChange={(val) => {
                          this._isMounted && this.setState({ selectedPricingPrice: val });
                        }}
                        onKeyDown={(e) => {}}
                      />
                      <br />
                    </div>
                  )}
                  no={() => (
                    <div>
                      <h2>View Pricing:</h2>
                      SLA:
                      <DropdownList
                        filter
                        disabled
                        data={this.state.contractsList}
                        textField="name"
                        value={this.state.selectedPricingContract}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingContract: val })
                        }
                      />
                      <br />
                      SKU:
                      <DropdownList
                        filter
                        disabled
                        data={this.state.productsList}
                        textField="sku"
                        value={this.state.selectedPricingSKU}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingSKU: val })
                        }
                      />
                      <br />
                      Hardware/Software Revision (if applicable):
                      <DropdownList
                        filter
                        disabled
                        data={[this.state.selectedPricingSKURevision]}
                        textField={(item) =>
                          item.hardware_revision +
                          "/" +
                          item.software_revision
                        }
                        value={this.state.selectedPricingSKURevision}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingSKU: val })
                        }
                      />
                      <br />
                      Job Type:
                      <DropdownList
                        filter
                        disabled
                        data={this.state.jobsList.map((job) => {
                          return job.name;
                        })}
                        textField="name"
                        value={this.state.selectedPricingJobType}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingJobType: val })
                        }
                      />
                      <br />
                      Currency Type:
                      <DropdownList
                        filter
                        disabled
                        data={this.state.currencyList.map((currency) => {
                          return currency.name;
                        })}
                        value={this.state.selectedPricingCurrency}
                        onChange={(val) =>
                          this._isMounted && this.setState({ selectedPricingCurrency: val })
                        }
                      />
                      <br />
                      Price:
                      <InputField
                        disabled={true}
                        type="number"
                        placeholder={
                          "Price (" + this.selectedPricingCurrency + ")"
                        }
                        value={this.state.selectedPricingPrice}
                        onChange={(val) => {
                          this._isMounted && this.setState({ selectedPricingPrice: val.replace('$','') });
                        }}
                        onKeyDown={(e) => {}}
                      />
                      <br />
                    </div>
                  )}
                />

                <Box display="flex" flexDirection="column">
                  <Can
                    role={UserStore.permissions}
                    perform="prices:edit"
                    yes={() => (
                      <>
                        <SubmitButton
                          text="Save"
                          disabled={this.state.buttonDisabled}
                          onClick={() => {
                            this.savePricing();
                          }}
                        />
                        {this.state.selectedPricingID === -1 ? (
                          ""
                        ) : (
                          <SubmitButton
                            text="Delete"
                            disabled={this.state.buttonDisabled}
                            onClick={() => {
                              this.deletePricing();
                            }}
                          />
                        )}
                      </>
                    )}
                    no={() => {
                      return null;
                    }}
                  />
                  <SubmitButton
                    text="Close"
                    disabled={this.state.buttonDisabled}
                    onClick={() => {
                      this._isMounted && this.setState({ openPricingModal: false });
                    }}
                  />
                </Box>
              </Box>
            }
          />
        </div>
      </div>
    );
  }
}

export default Contract;
