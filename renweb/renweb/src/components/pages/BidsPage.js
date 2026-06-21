import React from "react";
import { Tab, Tabs, TabList, TabPanel } from "react-tabs";
import "./react-tabs.css";
import UserStore from "../../stores/UserStore";
import { DropdownList, Multiselect } from "react-widgets";
import SubmitButton from "../reusableComponents/SubmitButton";
import Modal from "react-modal";
import Table from "../reusableComponents/ReactTable";
import { alertService } from "../common/alert.service";
import DeleteIcon from "@material-ui/icons/Delete";
import { Box, Grid, FormControlLabel, Checkbox } from "@material-ui/core";
import TextBox from "../reusableComponents/TextBox";
import PopUp from "../reusableComponents/PopUp";
import { withStyles } from "@material-ui/core/styles";
import { red } from "@material-ui/core/colors";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import Tooltip from "@material-ui/core/Tooltip";
import TableControlled from "../reusableComponents/TableControlled";
import {
  createAndDownloadWorkbook,
  readFileReturnHTML,
  readFileReturnJSON,
} from "../common/excel";
import { timeout } from "rxjs/operators";
import CircularProgressWithLabel from "../reusableComponents/CircularProgressWithLabel";
import Collapsible from "../reusableComponents/Collapsible";
import { utils, writeFile } from "xlsx";

Modal.setAppElement("#root");

class Bids extends React.Component {
  constructor(props){
      super(props);
      this._isMounted = false;
      this.state = {
          loadedDetails: false,
          bidUnitsList:[],
          activeBidsColumns:[
            {
              Header: "Customer Name",
              accessor: "customer.name",
            },
            {
              Header: "Bid Name",
              accessor: "name",
            },
            {
              Header: "Status",
              accessor: "status.name",
            },
          ],
          bidTableColumns:[
            {
              Header: "SKU",
              accessor: "productRevision.productRevisionDetails.sku",
            },
            {
              Header: "CLEI",
              accessor: "productRevision.productRevisionDetails.clei",
            },
            {
              Header: "Job Type",
              accessor: "jobType.name",
            },
            {
              Header: "Location",
              accessor: "location.name",
            },
            {
              Header: "Status",
              accessor: "statusType.name",
            },
            {
              Header: "",
              accessor: "delete",
            },
          ],
          SKUcolumns:[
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
          //contract fields
          contractColumns: [
            {
              Header: "Name",
              accessor: "name",
            },
            {
              Header: "Customer",
              accessor: "customer.name",
            },
            {
              Header: "TAT",
              accessor: "TAT",
            },
            {
              Header: "Warranty",
              accessor: "warranty",
            },
            {
              Header: "Primary Contact",
              accessor: "contact.name",
            },
          ],
          largeScreen: true,
          hover: false,
          tabIndex:0,
          activeBidsList:[],
          loadingBidsTable: false,
          allProductsNewBid:[],
          allCustomers:[],
          allSKUs:[],
          allJobs:[],
          allCurrencies:[],
          allBidStatuses:[],
          allBidContacts:[],
          allEnabledStatuses:[],
          allLocations:[],
          allCorporateEntities:[],
          subCoVendors:[],
          user: {},
          openDeleteProductConfirmPopup: false,
          openPriceSelectedPopUp: false,
          productToRemoveIndex: -1,
          filter1:"",
          filter2:false,
          filteredActiveBids:[],
          bidsListUpdate:[],
          showBidEditMenu: false,
          showBidRowEditMenu: false,
          showAddNewSKUPopUp: false,
          selectedActiveBidProductIndex:-1,
          selectedActiveBidProductID:-1,
          selectedActiveBidProductTAT:21,
          selectedActiveBidProductSKU:"",
          selectedActiveBidProductSKUFilter:"",
          selectedActiveBidProductCLEI:"",
          selectedActiveBidProductNSN:"",
          selectedActiveBidProductPrice:"",
          selectedActiveBidProductShippingCost:"",
          selectedActiveBidProductKittingFee:"",
          selectedActiveBidProductJobType:"",
          selectedActiveBidProductFormerJobType:"",
          selectedActiveBidProductStatus:"",
          selectedActiveBidProductCurrencyType:"",
          selectedActiveBidProductHardwareRevision:"",
          selectedActiveBidProductSoftwareRevision:"",
          selectedActiveBidProductAlternatives:[],
          selectedActiveBidProductRequiredStockLevel:null,
          selectedActiveBidProductRestockLevel:null,
          selectedActiveBidProductCustomerFilter:"",
          selectedActiveBidProductJobTypeFilter:"",
          selectedActiveBidProductPlatform:"",
          selectedActiveBidProductEnablementStatus:"",
          selectedActiveBidProductEnablementStatusOttawa:"",
          selectedActiveBidProductEnablementStatusDallas:"",
          selectedActiveBidProductWinningBidder: "",
          selectedActiveBidProductWinningBidPrice: "",
          selectedActiveBidProductRevisionsFiltered:[],
          selectedActiveBidProductSubCoVendor:"",
          selectedActiveBidIndex: -1,
          selectedActiveBidStatus:"",
          selectedActiveBidCorporateEntity:"",
          selectedActiveBidJobType:"",
          selectedActiveBidCurrencyType:"",
          selectedActiveBidRepairPrice:"",
          selectedActiveBidNTFPrice:"",
          selectedActiveBidTestOnlyPrice:"",
          selectedActiveBidWinningCompany:"",
          selectedActiveBidWinningPrice:"",
          selectedActiveBidCustomer:{},
          selectedActiveBidAgingValue:"",
          selectedActiveBidTAT: 21,
          selectedActiveBidName:"",
          selectedActiveBidWarranty:0,
          selectedActiveBidNewSKU:{},
          selectedActiveBidWinningBidder:"",
          selectedActiveBidWinningBidPrice:"",
          selectedPriceForSKU:"",
          loadingHistoricalSKUTable: false,
          newActiveBidName:"",
          newActiveBidCorporateEntity: "",
          newActiveBidWarranty:0,
          newActiveBidTATType:"",
          newActiveBidTATExtends:false,
          newActiveBidTAT:21,
          newActiveBidCustomerName:"",
          newActiveBidAgingValue:"",
          newActiveBidJobType:"",
          newActiveBidCurrencyType:"",
          newActiveBidRepairPrice:"",
          newActiveBidNTFPrice:"",
          newActiveBidTestOnlyPrice:"",
          newBidPopUpOpen: false,
          newBidOpen: false,
          newHistoricalBid: false,
          SKUFilter: "",
          historicalPricesForSKU:[],
          bidUploadingInProgress: false,
          bidUploadMessage: "",
          bidSubmissionSuccessOpen: false,
          bidLoadingProgressValue: 0,
          bidLoadingCurrentIndex:0,
          addSKUsToExistingContractPopUpOpen:"",
          contractsList: [],
          contractNamesList:[],
          loadingContractsTable: false,
          selectedContractIndex: -1,
          addToExistingContract: false,
          existingUnitInContractPopUp: false,
          existingUnit: [],
          bidsOkay: true,
          confirmUploadDeletePopup: false,
          bidsSheetWorker: undefined,
          enterBidWinner: false,
          showBidLostPopUp: false,
          showBidWonPopUp: false,
          newContractStartDate: "",
          newContractEndDate: "",
          confirmBidLostPopUp: false,
          bidsFromSheet: [],
          disableContinueBidScan: false,
          bidsToRemove:[],
          showCustomerLink: false,
          disabledSheetUpload: false,

          //duplicate rows in sheet uploads
          duplicateRow: {},
          duplicateRowPopUp: false,
      }
      this.handleInputChange = this.handleInputChange.bind(this);
      this.removeProductFromBidConfirmation = this.removeProductFromBidConfirmation.bind(this);
      this.handleCustomerCreate = this.handleCustomerCreate.bind(this);
      this.handleSKUCreate = this.handleSKUCreate.bind(this);
  }

  goToCustomer(){
    if (this.state.selectedActiveBidCustomer === {}){
      this.props.goToCustomer(this.state.newActiveBidCustomerName)
    } else {
      this.props.goToCustomer(this.state.selectedActiveBidCustomer.name)
    }
  }
  
  handleCustomerCreate(customer){
    this.setInputValue("newActiveBidCustomerName", customer)
    this.submitNewCustomer()
  }
  
  handleSKUCreate(sku){
    this.createNewProductEntry(sku)
  }

  async componentDidMount() {
    this._isMounted = true;
    this.updateDimensions();
    window.addEventListener("resize", this.updateDimensions.bind(this));
    await this.getBids(0, 10, ["", ""]);
    this._isMounted && this.setState({
      loadedDetails: true,
    });
    await this.getEnabledStatuses();
    await this.getCustomerNames();
    await this.getAllCorporateEntities();
    await this.getJobs();
    await this.getCurrencies();
    await this.getUser();
    await this.getBidStatuses();
    await this.getLocations();
    await this.getBidContacts();
    await this.getContracts(0, 10, ["", ""]);
    await this.getSKUsOnly(0, 21404, ["", ""]);
    await this.getSubCoVendors();
  }

  async componentWillUnmount() {
    this._isMounted = false;
    window.removeEventListener("resize", this.updateDimensions.bind(this));
  }

  removeProductFromBidConfirmation(index){
    this.setInputValue('openDeleteProductConfirmPopup', true);
    this.setInputValue('productToRemoveIndex', index);
  }
  
  DownloadBidAsExcel() {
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
      ],
    ];
    (this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions?
      this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions:[]).forEach((rev) => {
        console.log(rev)
      sheetData.push([
        rev.productRevision.productRevisionDetails.clei,
        rev.productRevision.productRevisionDetails.sku,
        rev.tat,
        '$'+parseFloat(rev.price.replace('$','')).toFixed(2).toString(),
        rev.jobType.name,
        rev.currencyType.name,
        rev.statusType?rev.statusType.name:"New Bid",
        rev.productRevision.hardwareRevision,
        rev.productRevision.softwareRevision,
      ]);
    });
    var today = new Date();
    var jsonData = {
      workbook:
        this.state.selectedActiveBidName + 
        " Pricing List " +
        today.getDate() +
        "-" +
        today.getMonth() +
        "-" +
        today.getFullYear() +
        ".xlsx",
      sheets: [{ name: "Bid Prices", data: sheetData }],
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

  updateBidRow(index){
    console.log(this.state.selectedActiveBidProductRevisionsFiltered[index])
    this.setInputValue('selectedActiveBidProductIndex',index);
    this.setInputValue("selectedActiveBidProductID", this.state.selectedActiveBidProductRevisionsFiltered[index].id);
    this.setInputValue("selectedActiveBidProductTAT", this.state.selectedActiveBidProductRevisionsFiltered[index].tat?this.state.selectedActiveBidProductRevisionsFiltered[index].tat:21);
    this.setInputValue("selectedActiveBidProductSKU", this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?
    this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision.productRevisionDetails.sku:"")
    this.setInputValue("selectedActiveBidProductCLEI", this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?
    this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision.productRevisionDetails.clei:"")
    this.setInputValue("selectedActiveBidProductNSN", this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?
    this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision.productRevisionDetails.nsn:"")
    this.setInputValue("selectedActiveBidProductPrice", '$'+parseFloat(this.state.selectedActiveBidProductRevisionsFiltered[index].price.replace('$','')).toFixed(2).toString());
    this.setInputValue("selectedActiveBidProductJobType", this.state.selectedActiveBidProductRevisionsFiltered[index].jobType?
    this.state.selectedActiveBidProductRevisionsFiltered[index].jobType.name:"");
    this.setInputValue("selectedActiveBidProductStatus", this.state.selectedActiveBidProductRevisionsFiltered[index].statusType?this.state.selectedActiveBidProductRevisionsFiltered[index].statusType.name:"");
    this.setInputValue("selectedActiveBidProductCurrencyType", this.state.selectedActiveBidProductRevisionsFiltered[index].currencyType.name);
    this.setInputValue("selectedActiveBidProductHardwareRevision", this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?
    this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision.hardwareRevision:"");
    this.setInputValue("selectedActiveBidProductSoftwareRevision", this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?
    this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision.softwareRevision:"");
    this.setInputValue("selectedActiveBidProductAlternatives", this.state.selectedActiveBidProductRevisionsFiltered[index].alternatives?
    this.state.selectedActiveBidProductRevisionsFiltered[index].alternatives.map((alt) => {return alt.sku}):[])
    this.setInputValue("selectedActiveBidProductRequiredStockLevel", this.state.selectedActiveBidProductRevisionsFiltered[index].unitRequirements?
    this.state.selectedActiveBidProductRevisionsFiltered[index].unitRequirements.riLevel:null)
    this.setInputValue("selectedActiveBidProductRestockLevel", this.state.selectedActiveBidProductRevisionsFiltered[index].unitRequirements?
    this.state.selectedActiveBidProductRevisionsFiltered[index].unitRequirements.rsLevel:null)
    this.setInputValue("selectedActiveBidProductCustomerFilter", this.state.allCustomers[0]);
    this.setInputValue("selectedActiveBidProductJobTypeFilter", this.state.allJobs[0]);
    this.setInputValue("selectedActiveBidProductPlatform",this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?
    this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision.productRevisionDetails.platform.name:"");

    console.log(this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision)

    let loc1ID = this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?((this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision.productRevisionDetails.enabled[0].location_id === 1? "Ottawa":"Dallas") + " - " +
    this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision.productRevisionDetails.enabled[0].enabled_status.status):""

    let loc2ID = this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?((this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision.productRevisionDetails.enabled[1].location_id === 2? "Dallas":"Ottawa") + " - " +
    this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision.productRevisionDetails.enabled[1].enabled_status.status):""

    this.setInputValue("selectedActiveBidProductEnablementStatus",this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?
    (loc1ID + " , " + loc2ID):"");
    this.setInputValue("selectedActiveBidProductEnablementStatusOttawa",this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?
    (loc1ID.split(' - ')[0] === "Ottawa"?loc1ID:loc2ID):"");
    this.setInputValue("selectedActiveBidProductEnablementStatusDallas",this.state.selectedActiveBidProductRevisionsFiltered[index].productRevision?
    (loc1ID.split(' - ')[0] === "Dallas"?loc1ID:loc2ID):"");
  }

    //Method to pull all rows associated with the selected awarded bid. The page index and page size are used to pull a certain range and size of the selected bid rows' list
  async getSelectedBidRows(){
    try {
      let res = await fetch("/getSelectedBidRows", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contractName: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].name.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.bidRows !== null){
          this._isMounted && this.setState({
            selectedActiveBidProductRevisionsFiltered: result.bidRows,
          })
        } else {
          alertService.warn("There are no rows with SKUs in the system associated with this bid.")
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  updateBid(index) {
    this._isMounted && this.setState({
      showBidEditMenu: true,
      selectedActiveBidIndex: index,
      selectedActiveBidCorporateEntity: this.state.filteredActiveBids[index].corporateEntity?this.state.filteredActiveBids[index].corporateEntity.name:"",
      selectedActiveBidJobType: this.state.filteredActiveBids[index].jobType?this.state.filteredActiveBids[index].jobType.name:"",
      selectedActiveBidCurrencyType: this.state.filteredActiveBids[index].currencyType?this.state.filteredActiveBids[index].currencyType.name:"",
      selectedActiveBidStatus: this.state.filteredActiveBids[index].status?this.state.filteredActiveBids[index].status.name:"",
      selectedActiveBidNTFPrice: this.state.filteredActiveBids[index].jobType.name === "No Trouble Found"? '$'+parseFloat(this.state.filteredActiveBids[index].price.replace('$','')).toFixed(2).toString():"",
      selectedActiveBidRepairPrice: this.state.filteredActiveBids[index].jobType.name === "Repair"? '$'+parseFloat(this.state.filteredActiveBids[index].price.replace('$','')).toFixed(2).toString():"",
      selectedActiveBidTestOnlyPrice: this.state.filteredActiveBids[index].jobType.name === "Test"? '$'+parseFloat(this.state.filteredActiveBids[index].price.replace('$','')).toFixed(2).toString():"",
      selectedActiveBidTAT: this.state.filteredActiveBids[index].TAT,
      selectedActiveBidName: this.state.filteredActiveBids[index].name,
      selectedActiveBidWarranty: this.state.filteredActiveBids[index].warranty,
      selectedActiveBidCustomer: this.state.filteredActiveBids[index].customer,
      selectedActiveBidAgingValue: this.state.filteredActiveBids[index].agingValue?this.state.filteredActiveBids[index].agingValue:"",
    }, () => {
      this.getSelectedBidRows();
    });
  }

  setInputValue(property, val) {
    this._isMounted && this.setState(
      {
        [property]: val,
      },
      () => {
        if (property === "selectedActiveBidProductJobTypeFilter" && val !== "") {
          this.applyHistoricalSKUFilter();
        }
        if (property === "selectedActiveBidProductCustomerFilter" && val !== "") {
          this.applyHistoricalSKUFilter();
        }
      }
    );
  }

  applyFilter() {
    this.getBids(0, this.state.bidsPageSize, [this.state.filter1,this.state.filter2])
  }

  applyHistoricalSKUFilter(){
    this.getHistoricalPricesForSKU(0, this.state.pageSize, [
      this.state.selectedActiveBidProductRevisionsFiltered[this.state.selectedActiveBidProductIndex]?
        (this.state.selectedActiveBidProductRevisionsFiltered[this.state.selectedActiveBidProductIndex].productRevision?
        this.state.selectedActiveBidProductRevisionsFiltered[this.state.selectedActiveBidProductIndex].productRevision.productRevisionDetails.sku:this.state.selectedActiveBidNewSKU.sku):this.state.selectedActiveBidNewSKU.sku,

      this.state.selectedActiveBidProductRevisionsFiltered[this.state.selectedActiveBidProductIndex]?
        (this.state.selectedActiveBidProductRevisionsFiltered[this.state.selectedActiveBidProductIndex].productRevision?
          this.state.selectedActiveBidProductRevisionsFiltered[this.state.selectedActiveBidProductIndex].productRevision.productRevisionDetails.clei:this.state.selectedActiveBidNewSKU.clei):this.state.selectedActiveBidNewSKU.clei,

      this.state.selectedActiveBidProductRevisionsFiltered[this.state.selectedActiveBidProductIndex]?
        (this.state.selectedActiveBidProductRevisionsFiltered[this.state.selectedActiveBidProductIndex].productRevision?
        this.state.selectedActiveBidProductRevisionsFiltered[this.state.selectedActiveBidProductIndex].productRevision.productRevisionDetails.nsn:this.state.selectedActiveBidNewSKU.nsn):this.state.selectedActiveBidNewSKU.nsn,

      this.state.selectedActiveBidProductCustomerFilter,
      this.state.selectedActiveBidProductJobTypeFilter,
    ])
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
        if (name === "filter2") {
          this.applyFilter();
        }
        if (name === "filter1") {
          this.applyFilter();
        }
      }
    );
  }

  updateDimensions(){
    if (window.innerWidth > 960) {
      this.setInputValue('largeScreen',true)
    } else {
      this.setInputValue('largeScreen',false)
    }
  }

  async getAgingValueForCustomer(customerName, isForNewBid){
    try {
      let res = await fetch("/getAgingValueForCustomer", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: customerName,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
        if (isForNewBid === true){
          this.setState({
            newActiveBidAgingValue: result.agingValue,
          })
        } else {
          this.setState({
            selectedActiveBidAgingValue: result.agingValue,
          })
        }
      } else if (result && result.success === false) {
        console.log(result.msg)
      }
    } catch (e) {
      console.log(e);
    }
  }

  async createNewProductEntry(missingUnit){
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

  selectContract(index) {
    this._isMounted && this.setState({
      selectedContractIndex: index,
    });
  }

  verifyNewContract(){
    let verified = true
    for (let i = 0; i < this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions.length; i++){
      let element = this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions[i]
      if (!element.jobType || !element.location){
        alertService.error("This bid can't be turned into a SLA until all SKU fields are populated. Row "+i.toString()+" does not satisfy this requirement.")
        verified = false
      } else if (!element.tat && !this.state.filteredActiveBids[this.state.selectedActiveBidIndex].TAT) {
        alertService.error("This bid can't be turned into a SLA until all rows have a TAT specified or the bid has a default TAT. Row "+i.toString()+" does not satisfy this requirement.")
        verified = false
      } else if (!element.price && !this.state.filteredActiveBids[this.state.selectedActiveBidIndex].price) {
        alertService.error("This bid can't be turned into a SLA until all rows have a price for the specified job type or the bid has a default price for the specified job type. Row "+i.toString()+" does not satisfy this requirement.")
        verified = false
      } else {
        verified = true
      }
      if (!element.tat && verified === true){
        element.tat = this.state.filteredActiveBids[this.state.selectedActiveBidIndex].TAT
        let bidsList = this.state.filteredActiveBids
        bidsList[this.state.selectedActiveBidIndex].productRevisions[i] = element
        this._isMounted && this.setState({filteredActiveBids: bidsList})
      }
      
      if (!element.price && verified === true){
        element.price = '$'+parseFloat(this.state.filteredActiveBids[this.state.selectedActiveBidIndex].price.replace('$','')).toFixed(2).toString()
        let bidsList = this.state.filteredActiveBids
        bidsList[this.state.selectedActiveBidIndex].productRevisions[i] = element
        this._isMounted && this.setState({filteredActiveBids: bidsList})
      }
    }
    if (verified === true){
      this.setInputValue("showBidWonPopUp", true)
    }
  }

  closeActiveBidProduct(){
    this.setInputValue('selectedActiveBidProductPlatform','')
    this.setInputValue('selectedActiveBidProductID',-1)
    this.setInputValue('selectedActiveBidProductIndex',-1)
    this.setInputValue('selectedActiveBidProductEnablementStatus','')
    this.setInputValue('selectedActiveBidProductTAT',21)
    this.setInputValue('selectedActiveBidProductSKU','')
    this.setInputValue('selectedActiveBidProductSKUFilter','')
    this.setInputValue('selectedActiveBidProductCLEI','')
    this.setInputValue('selectedActiveBidProductNSN','')
    this.setInputValue('selectedActiveBidProductPrice','')
    this.setInputValue('selectedActiveBidShippingCost','')
    this.setInputValue('selectedActiveBidKittingFee','')
    //this._isMounted && this.setState({selectedActiveBidProductJobType: ''})
    this.setInputValue('selectedActiveBidProductJobType','')
    this.setInputValue('selectedActiveBidProductStatus','')
    this.setInputValue('selectedActiveBidProductCurrencyType','')
    this.setInputValue('selectedActiveBidProductHardwareRevision','')
    this.setInputValue('selectedActiveBidProductSoftwareRevision','')
    this.setInputValue('selectedActiveBidProductWinningBidder','')
    this.setInputValue('selectedActiveBidProductWinningBidPrice','')
    this.setInputValue('showBidRowEditMenu',false)
  }

  closeActiveBid(){
    this.setInputValue("selectedActiveBidCustomer",{})
    this.setInputValue("selectedActiveBidAgingValue","")
    this.setInputValue("selectedActiveBidName","")
    this.setInputValue("selectedActiveBidTAT",21)
    this.setInputValue("selectedActiveBidRepairPrice","")
    this.setInputValue("selectedActiveBidNTFPrice","")
    this.setInputValue("selectedActiveBidTestOnlyPrice","")
    this.setInputValue("selectedActiveBidWarranty",-1)
    this.setInputValue("selectedActiveCorporateEntity","")
    this.setInputValue("selectedActiveBidJobType","")
    this.setInputValue("selectedActiveBidCurrencyType","")
    this.setInputValue("selectedBidOpen",false)
    this.setInputValue("showBidEditMenu",false)
    this.setInputValue("addToExistingContract", false)
    this.setInputValue("tabIndex",0)
    this.setInputValue("newBidOpen",false)
    this.setInputValue("disableContinueBidScan",false)
    this.setInputValue("disabledSheetUpload",false)
    this.setInputValue("newActiveBidCustomerName","")
    this.setInputValue("newActiveBidAgingValue","")
    this.setInputValue("newActiveBidName","")
    this.setInputValue("newActiveBidCorporateEntity","")
    this.setInputValue("newActiveBidTAT",21)
    this.setInputValue("newActiveBidRepairPrice","")
    this.setInputValue("newActiveBidNTFPrice","")
    this.setInputValue("newActiveBidTestOnlyPrice","")
    this.setInputValue("newActiveBidWarranty",-1)
    this.setInputValue("newActiveBidJobType","")
    this.setInputValue("newActiveBidCurrencyType","")
  }

  async downloadSampleSheet() {
    var sheetData = this.state.newHistoricalBid?[
      [
        "SKU",
        "CLEI7",
        "NATO Stock Number",
        "Job Type",
        "Hardware Revision",
        "Software Revision",
        "Price",
        "Currency Type",
        "Status",
        "TAT",
        "Location",
        "Required Stock Level",
        "Restock Level",
        "Bid Winner",
        "Winning Price",
      ],
    ]:[
      [
        "SKU",
        "CLEI7",
        "NATO Stock Number",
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
        "Shipping Cost",
        "Kitting Fee",
      ],
    ];
    var sampleList = this.state.newHistoricalBid?[
      {
        SKU: "542-0423",
        CLEI7: "Unspecified",
        NSN:"",
        JobType: "Repair",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        Price: "$20.00",
        CurrencyType:"CAD",
        Status:"Bid Won",
        TAT: 21,
        Location:"Ottawa",
        RequiredStockLevel: "20",
        RestockLevel: "20",
        BidWinner: "Verizon Wireless",
        WinningPrice: "$40.00",
      },
      {
        SKU: "NTCF07NQ",
        CLEI7: "Unspecified",
        NSN:"",
        JobType: "Repair",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        Price: "$40.00",
        CurrencyType:"CAD",
        Status:"Bid Lost",
        TAT: 21,
        Location:"Ottawa",
        RequiredStockLevel: "20",
        RestockLevel: "20",
        BidWinner: "Verizon Wireless",
        WinningPrice: "$40.00",
      },
      {
        SKU: "R-UN375D",
        CLEI7: "Unspecified",
        NSN:"",
        JobType: "Repair",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        Price: "$30.00",
        CurrencyType:"CAD",
        Status:"Bid Won",
        TAT: 21,
        Location:"Ottawa",
        RequiredStockLevel: "20",
        RestockLevel: "20",
        BidWinner: "Verizon Wireless",
        WinningPrice: "$40.00",
      },
    ]:[
      {
        SKU: "542-0423",
        CLEI7: "Unspecified",
        NSN:"",
        JobType: "Repair",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        Price: "$20.00",
        CurrencyType:"CAD",
        TAT: 21,
        Location:"Ottawa",
        RequiredStockLevel: "20",
        RestockLevel: "20",
        AlternateReplacement: "R-UN375D",
        SubCoVendor:"",
        ShippingCost: "$20.00",
        KittingFee: "$20.00",
      },
      {
        SKU: "NTCF07NQ",
        CLEI7: "Unspecified",
        NSN:"",
        JobType: "Repair",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        Price: "$40.00",
        CurrencyType:"CAD",
        TAT: 21,
        Location:"Ottawa",
        RequiredStockLevel: "20",
        RestockLevel: "20",
        AlternateReplacement: "542-0423",
        SubCoVendor:"",
        ShippingCost: "$20.00",
        KittingFee: "$20.00",
      },
      {
        SKU: "R-UN375D",
        CLEI7: "Unspecified",
        NSN:"",
        JobType: "Repair",
        HardwareRevision: "Unspecified",
        SoftwareRevision: "Unspecified",
        Price: "$30.00",
        CurrencyType:"CAD",
        TAT: 21,
        Location:"Ottawa",
        RequiredStockLevel: "20",
        RestockLevel: "20",
        AlternateReplacement: "NTCF07NQ",
        SubCoVendor:"",
        ShippingCost: "$20.00",
        KittingFee: "$20.00",
      },
    ];
    sampleList.forEach((prod) => {
      this.state.newHistoricalBid?
      sheetData.push([
        prod.SKU,
        prod.CLEI7,
        prod.NSN,
        prod.JobType,
        prod.HardwareRevision,
        prod.SoftwareRevision,
        prod.Price,
        prod.CurrencyType,
        prod.Status,
        prod.TAT,
        prod.Location,
        prod.RequiredStockLevel,
        prod.RestockLevel,
        prod.BidWinner,
        prod.WinningPrice,
      ]):sheetData.push([
        prod.SKU,
        prod.CLEI7,
        prod.NSN,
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
        prod.ShippingCost,
        prod.KittingFee,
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
      sheets: [{ name: "Bid Rows", data: sheetData }],
    };
    createAndDownloadWorkbook(jsonData);
  }

  async submitBidAsContract(){
    if (this.state.newContractEndDate === "") {
      alertService.error("Please enter an end date for this new SLA")
      return;
    }
    var dateRegex = /\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(this.state.newContractEndDate)) {
      alertService.error("Please enter an end date in the following format: YYYY-MM-DD")
      return;
    }
    
    try {
      let res = await fetch("/submitBidAsContract", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bidID: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].id,
          startDate: this.state.newContractStartDate,
          endDate: this.state.newContractEndDate,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
        alertService.success("Successfully converted bid into SLA.");
      } else if (result && result.success === false) {
        console.log(result.msg);
        
      }
    } catch (e) {
      console.log(e);
    }
    
    for (let i = 0; i < this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions.length; i++){
      let element = this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions[i]
      try {
        let res = await fetch("/submitBidAsContractRows", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            bidID: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].id,
            priceRow: element,
            winner: this.state.selectedActiveBidWinningBidder.replace("'","''"),
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          this.getCustomerNames();
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    this.getBids(0, 10, ["", ""])
    this.getContracts(0, 10, ["", ""])
  }

  async getContracts(pageIndex, pageSize, filters) {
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
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        console.log("Got contracts")
        this._isMounted && this.setState({
          contractsList: result.contracts || [],
          contractNamesList: result.contracts?result.contracts.map((item) => {return item.name}) : [],
          contractsPageCount: Math.ceil(result.total / pageSize),
        });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue('loadingContractsTable',false)
  }

  async submitNewCustomer(){
    let inputOkay = true
    if (this.state.newActiveBidCustomerName === "" || !this.state.newActiveBidCustomerName) {
      alertService.error("Customer Name cannot be empty");
      inputOkay = false;
    }
    
    if (inputOkay === true) {
      try {
        let res = await fetch("/submitNewCustomer", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerName: this.state.newActiveBidCustomerName.replace("'","''"),
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          alertService.success("Successfully submitted the new customer.");
          this.getCustomerNames();
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
  }

  async getHistoricalPricesForSKU(pageIndex, pageSize, filters){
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
          CLEIFilter: filters[1],
          NSNFilter: filters[2],
          customerFilter: filters[3].replace("'","''"),
          jobTypeFilter: filters[4],
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.total != 0){
          let pricingRows = result.products
          let pricingRowsUpdated =  result.products
          pricingRows.forEach(row => {

            pricingRowsUpdated[pricingRows.indexOf(row)].repairPrice = 
            row.jobType.name === "Repair"?'$'+parseFloat(row.price.replace('$','')).toFixed(2).toString():"";

            pricingRowsUpdated[pricingRows.indexOf(row)].testOnlyPrice = 
            row.jobType.name === "Test"?'$'+parseFloat(row.price.replace('$','')).toFixed(2).toString():"";

            pricingRowsUpdated[pricingRows.indexOf(row)].subCoPrice = 
            row.jobType.name === "SubCo"?'$'+parseFloat(row.price.replace('$','')).toFixed(2).toString():"";

            pricingRowsUpdated[pricingRows.indexOf(row)].NTFPrice = 
            row.jobType.name === "No Trouble Found"?'$'+parseFloat(row.price.replace('$','')).toFixed(2).toString():"";
          })

          this.setState({
            historicalPricesForSKU: pricingRowsUpdated,
            pageCount: Math.ceil(result.total / pageSize),
          })
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue("loadingHistoricalSKUTable",false)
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

  async getEnabledStatuses(){
    try {
      let res = await fetch("/getEnabledStatuses", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        }
      });

      let result = await res.json();
      if (result.enabledStatuses && result.success) {
        console.log("Got enabled statuses")
        let enabledStatuses = []
        result.enabledStatuses.forEach(element => {
          enabledStatuses.push(element.status)
        });
        this._isMounted && this.setState({ allEnabledStatuses: enabledStatuses });
      } else if (result && result.success === false) {
        console.log(result.msg);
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
        let locations = []
        result.locations.forEach(element => {
          locations.push(element)
        });
        this._isMounted && this.setState({ allLocations: locations });
      } else if (result && result.success === false) {
        console.log(result.msg);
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

  async getBidContacts(){
    try {
      let res = await fetch("/getEmployees", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        }
      });

      let result = await res.json();
      if (result.employees && result.success) {
        console.log("Got bid contacts")
        let contactNames = []
        result.employees.forEach(element => {
          contactNames.push(element.name)
        });
        this._isMounted && this.setState({ allBidContacts: contactNames });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getBidStatuses(){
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
        let statusNames = []
        result.bidStatuses.forEach(element => {
          statusNames.push(element.name)
        });
        this._isMounted && this.setState({ allBidStatuses: statusNames });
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

  async getBids(pageIndex, pageSize, filters) {
    this._isMounted && this.setState({loadingBidsTable: true, bidsPageSize : pageSize, filteredActiveBids: []})
    try {
      let res = await fetch("/getBids", {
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
      if (result.bids && result.success) {
        console.log("Got bids")
        let list = result.bids
        list.sort((a,b) => (a.customer.name > b.customer.name) ? 1:-1)
        this._isMounted && this.setState({
          filteredActiveBids: list,
          bidsListUpdate: list,
          bidsPageCount: Math.ceil(result.total / pageSize),
        });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setInputValue("loadingBidsTable", false);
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
        let resultCurrenciesList = []
        result.currencies.forEach(element => {
          if (!element.name.includes('EUR')){
            resultCurrenciesList.push(element.name);
          }
        });
        this._isMounted && this.setState({
          allCurrencies: resultCurrenciesList
        });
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
        console.log("Got customer names")
        let resultCustomers = []
        result.customers.forEach(element => {
          resultCustomers.push(element.name)
        });
        this._isMounted && this.setState({ allCustomers: resultCustomers });
      } else if (result && result.success === false) {
        console.log(result.msg);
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
        let resultJobs = []
        result.jobs.forEach(element => {
          resultJobs.push(element.name)
        });
        this._isMounted && this.setState({ allJobs: resultJobs });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  bidSheetScanWorker(postMessage){
    let scanBidUpload = `onmessage = (e) => {
      let bidsOkay = e.data.bidsOkay
      let bidsFromSheet = e.data.bidsSheet
      let unitsToAdd = bidsFromSheet
      let length = bidsFromSheet.length
      let allSubCoVendors = e.data.allSubCoVendors
      let allBidStatuses = e.data.allBidStatuses
      let allLocations = e.data.allLocations
      let allJobs = e.data.allJobs
      let newHistoricalBid = e.data.newHistoricalBid
      let contract = e.data.contract
      let addToExistingContract = e.data.addToExistingContract
      let allSKUs = e.data.allSKUs
      let startingIndex = e.data.startingIndex
      let progressValue = e.data.bidLoadingProgressValue
      let duplicateRowFirst = e.data.duplicateRowFirst
      let addedBids = []
      for (let i = startingIndex; i < bidsFromSheet.length; i++){
        let Bid = bidsFromSheet[i]
        progressValue = i*100/length
        if (duplicateRowFirst){
          if (JSON.stringify(duplicateRowFirst) === JSON.stringify(Bid)){
            continue
          }
        }
        if (!Bid['Location'] || Bid['Location'] === ""){
            bidsOkay = false;
            postMessage({rowToRemove: Bid, message:'The Location at row index ' + i.toString() + ' cannot be empty.'})
        } else if (!allLocations.includes(Bid['Location'])){
            bidsOkay = false;
            postMessage({rowToRemove: Bid, message:'The Location at row index ' + i.toString() + ' does not exist in the database.'})
        }

        if (!Bid['Job Type'] || Bid['Job Type'] === ""){
            bidsOkay = false;
            postMessage({rowToRemove: Bid, message:'The Job Type at row index ' + i.toString() + ' cannot be empty.'})
        } else if (!allJobs.includes(Bid['Job Type'])){
            bidsOkay = false;
            postMessage({rowToRemove: Bid, message:'The Job Type at row index ' + i.toString() + ' does not exist in the database.'})
        }


        if ((!Bid['CLEI7'] && Bid['CLEI7'] === "") || (!Bid['SKU'] && Bid['SKU'] === "")){
            bidsOkay = false;
            postMessage({rowToRemove: Bid, message:'Both SKU and CLEI7 at row index ' + i.toString() + ' cannot be empty.'})
        }


        if (Bid['CLEI7'] && Bid['CLEI7'] !== ""){
            var CLEIRegex = /^[a-zA-Z0-9]{10,}$/;
            if (!CLEIRegex.test(Bid['CLEI7'])) {
              bidsOkay = false;
              postMessage({rowToRemove: Bid, message:'The CLEI7 at row index ' + i.toString() + ' cannot must be of the proper format.'})
            }
        }

        if (newHistoricalBid){//historical bid data upload
          if (!Bid['Price'] || Bid['Price'] === ""){
            bidsOkay = false;
            postMessage({rowToRemove: Bid, message:'The Price at row index ' + i.toString() + ' cannot be empty.'})
          }
          if (!Bid['Status'] || Bid['Status'] === ""){
            bidsOkay = false;
            postMessage({rowToRemove: Bid, message:'The Status at row index ' + i.toString() + ' cannot be empty.'})
          } else {
            if (!['Bid Won','Bid Lost'].includes(Bid['Status'])){
                bidsOkay = false;
                postMessage({rowToRemove: Bid, message:'The Status at row index ' + i.toString() + ' must either be Bid Lost or Bid Won for historical bid uploads.'})
            }
            if (['Bid Lost'].includes(Bid['Status'])){
                if ((!Bid['Bid Winner'] || Bid['Bid Winner'] === '') || (!Bid['Winning Price'] || Bid['Winning Price'] === '')) {
                bidsOkay = false;
                postMessage({rowToRemove: Bid, message:'Neither the Bid Winner nor the Winning Bid Price at row index ' + i.toString() + ' can be empty.'})
                }
            }
          } 
        } else {
          //If the job type is SubCo for any row, the price and vendor name must be present. The vendor name must also exist in rentrack_live and is of type SubCo
          if (Bid['Job Type'].includes("SubCo") && (!Bid['SubCo Vendor'] || Bid['SubCo Vendor'] === "" || !Bid['Price'] || Bid['Price'] === "")){
            bidsOkay = false;
            postMessage({rowToRemove: Bid, message:'For any row of Job Type SubCo, the vendor name and price MUST be present.'})
          }
          if (Bid['Job Type'].includes("SubCo") && allSubCoVendors.includes(Bid['SubCo Vendor']) === false){
            bidsOkay = false;
            postMessage({rowToRemove: Bid, message:'For any row of Job Type SubCo, the vendor name must exist in the database.'})
          }
        }
        if (addToExistingContract) {
          //For adding units to an existing contract
          let item = Bid
          if (contract.productRevisions){
            for (let j = 0; j < contract.productRevisions.length; j++){
              if (contract.productRevisions[j].productRevision.productRevisionDetails.sku === item['SKU'] && contract.productRevisions[j].jobType.name === item['Job Type']){
                postMessage({existingUnit: item, progressValue: progressValue})
              }
            }
          }

          if (!allSKUs.includes(Bid['SKU'])){
              bidsOkay = false;
              postMessage({missingUnit: Bid, progressValue: progressValue, message: 'The SKU - ' + Bid['SKU'] + ' is missing from the database.'})
              //break;
          }
        }
        addedBids.forEach(bid => {
          if (JSON.stringify(bid) === JSON.stringify(Bid)){
            postMessage({bidDuplicate: Bid, progressValue: progressValue})
          }
        })
        addedBids.push(Bid)
        postMessage({progressValue: progressValue, currentIndex: i})
      }
      postMessage({unitsToAdd: addedBids, bidsOkay: bidsOkay, progressValue: 100})
    }`
    this.setInputValue("bidUploadingInProgress", true)
    let blob = new Blob([scanBidUpload], { type: 'application/javascript' });
    let url = URL.createObjectURL(blob);
    let bSW = new Worker(url)
    this.setInputValue("bidsSheetWorker", bSW)
    bSW.postMessage(postMessage)
    let unitsToAdd = this.state.bidsFromSheet
    bSW.onmessage = (e) => {
      if (e.data.progressValue && e.data.currentIndex && !e.data.unitsToAdd){
        //update the progress bar only
        this.setInputValue("bidLoadingProgressValue", e.data.progressValue)
        this.setInputValue("bidLoadingCurrentIndex", e.data.currentIndex)
      } else if(e.data.rowToRemove) {
        // requirement error
        //this.state.bidsSheetWorker.terminate()
        //this.setInputValue("bidUploadingInProgress", false)
        //this.setInputValue("bidLoadingCurrentIndex", 0)
        //this.setInputValue("bidLoadingProgressValue", 0)
        let bidsToRemove = this.state.bidsToRemove
        bidsToRemove.push(e.data.rowToRemove)
        this._isMounted && this.setState({bidsToRemove: bidsToRemove})
        alertService.warn(e.data.message)
      } else if (e.data.missingUnit) { // if a SKU from the bid sheet doesn't exist in the products tables, add default details
        //this.createNewProductEntry(e.data.missingUnit)
        let bidsToRemove = this.state.bidsToRemove
        bidsToRemove.push(e.data.missingUnit)
        this._isMounted && this.setState({bidsToRemove: bidsToRemove})
        alertService.warn(e.data.message)
      } else if (e.data.existingUnit){
        // if the bid sheet scan runs into a SKU + Job Type pair that already exists in the contract being updated.
        this.setInputValue("bidLoadingProgressValue", e.data.progressValue)
        this.setInputValue("bidUploadingInProgress", false)
        this.setInputValue("existingUnit", e.data.existingUnit)
        this.setInputValue("existingUnitInContractPopUp",true)
        this.state.bidsSheetWorker.terminate()
      } else if (e.data.bidDuplicate) {
        // if a duplicate bid row is caught while scanning the sheet
        this.setInputValue("bidLoadingProgressValue", e.data.progressValue)
        this.setInputValue("bidUploadingInProgress", false)
        this.setInputValue("duplicateRow", e.data.bidDuplicate)
        console.log(this.state.duplicateRow)
        this.setInputValue("duplicateRowPopUp",true)
        this.state.bidsSheetWorker.terminate()
      } else if (e.data.progressValue && e.data.unitsToAdd && !e.data.currentIndex) {
        //when the upload is complete
        this.setInputValue("bidLoadingProgressValue", e.data.progressValue)
        if (Math.ceil(this.state.bidLoadingProgressValue) === 100){
          this.setInputValue("bidUploadingInProgress", false)
          unitsToAdd = e.data.unitsToAdd
          this.setInputValue("bidsOkay", e.data.bidsOkay)
          for (let i = 0; i < unitsToAdd.length; i++){
            for (let j = 0; j < this.state.bidsToRemove.length; j ++){
              if (this.state.bidsToRemove[j]['SKU'] === unitsToAdd[i]['SKU'] && 
              this.state.bidsToRemove[j]['CLEI7'] === unitsToAdd[i]['CLEI7'] && 
              this.state.bidsToRemove[j]['Currency Type'] === unitsToAdd[i]['Currency Type'] && 
              this.state.bidsToRemove[j]['Hardware Revision'] === unitsToAdd[i]['Hardware Revision'] && 
              this.state.bidsToRemove[j]['Job Type'] === unitsToAdd[i]['Job Type'] && 
              this.state.bidsToRemove[j]['Location'] === unitsToAdd[i]['Location'] && 
              this.state.bidsToRemove[j]['Price'] === '$'+parseFloat(unitsToAdd[i]['Price'].replace('$','')).toFixed(2).toString() && 
              this.state.bidsToRemove[j]['Alternative Replacement (SKU)'] === unitsToAdd[i]['Alternative Replacement (SKU)'] && 
              this.state.bidsToRemove[j]['Software Revision'] === unitsToAdd[i]['Software Revision'] && 
              this.state.bidsToRemove[j]['TAT'] === unitsToAdd[i]['TAT']){
                unitsToAdd.splice(i,1)
                i--
                break
              }  
            }
          }
          
          this._isMounted && this.setState({
            bidUnitsList: unitsToAdd,
          });
          this.setInputValue("disableContinueBidScan",true)
          this.setInputValue("bidLoadingProgressValue",0)
          alertService.success('Successfully scanned bid sheet.')
          if (this.state.bidsOkay){
            alertService.success('There were no issues with any rows in the spreadsheet.')
          } else {
            alertService.warn('There were multiple missing requirements in the uploaded spreadsheet, and the associated rows have been removed from the data to be saved with the bid.')
          }
        }
      }
    }
  }

  async HandleUploadBidSheet() {
    if (this.state.BidSheetToUpload && ((this.state.selectedContractIndex !== -1 && this.state.addToExistingContract === true) || this.state.addToExistingContract === false)) {
      this.setInputValue("bidUploadingInProgress", true)
      this.setInputValue("bidUploadMessage", "LOADING")
      let bidsFromSheet = await readFileReturnJSON(
        this.state.BidSheetToUpload,
        "Bid Rows"
      );
      if (bidsFromSheet.length == 0) {
        alertService.error("The uploaded spreadsheet is either empty or not in the required format. Please download a sample spreadsheet to ensure your uploaded sheet is in the correct format.")
        this.setInputValue("bidUploadingInProgress",false)
      } else {
        this.setInputValue("bidsOkay", true)
        //bidsFromSheet.pop()
        this.setInputValue("bidsFromSheet",bidsFromSheet)
        this.bidSheetScanWorker({
          startingIndex: this.state.bidLoadingCurrentIndex,
          bidsSheet: bidsFromSheet,
          bidsOkay: this.state.bidsOkay,
          allSubCoVendors: this.state.subCoVendors.map(vendor => vendor.name),
          allBidStatuses: this.state.allBidStatuses,
          allLocations: this.state.allLocations,
          allJobs: this.state.allJobs,
          newHistoricalBid: this.state.newHistoricalBid,
          addToExistingContract: this.state.addToExistingContract,
          contract: this.state.contractsList[this.state.selectedContractIndex],
          allSKUs: this.state.allSKUs.map((item) => {return item.sku}),
          bidLoadingProgressValue: this.state.bidLoadingProgressValue,
        })
      }
    } else if (this.state.selectedContractIndex === -1 && this.state.addToExistingContract === true) {
      alertService.error('Please select an existing SLA.')
    } else {
      alertService.error("Please upload a valid bid sheet first.")
    }
  }

  async removeThisProductFromBid(){
    try {
      let res = await fetch("/removeThisProductFromBid", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bidID: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].id,
          revisionID: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions[this.state.productToRemoveIndex].productRevision.revID,
          jobTypeID: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions[this.state.productToRemoveIndex].jobType.id,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
        alertService.success("Successfully deleted the selected product from the associated bid.");
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async submitChangesToBid(){
    try{
      let res = await fetch("/submitChangesToBid", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bidID: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].id,
          TAT: this.state.selectedActiveBidTAT,
          price: (this.state.selectedActiveBidRepairPrice === ""?
          (this.state.selectedActiveBidNTFPrice === ""?
          this.state.selectedActiveBidTestOnlyPrice:
          this.state.selectedActiveBidNTFPrice):
          this.state.selectedActiveBidRepairPrice),
          corporateEntity: this.state.selectedActiveBidCorporateEntity,
          jobType: this.state.selectedActiveBidJobType,
          currencyType: this.state.selectedActiveBidCurrencyType,
          warrantyPeriod: this.state.selectedActiveBidWarranty,
          winner: this.state.selectedActiveBidWinningBidder.replace("'","''"),
          winningBidPrice: this.state.selectedActiveBidWinningBidder == ""?'$'+parseFloat(this.state.selectedActiveBidWinningBidPrice.replace('$','')).toFixed(2).toString()
          :(this.state.selectedActiveBidRepairPrice === ""?
          (this.state.selectedActiveBidNTFPrice === ""?
          this.state.selectedActiveBidTestOnlyPrice:
          '$'+parseFloat(this.state.selectedActiveBidNTFPrice.replace('$','')).toFixed(2).toString()):
          '$'+parseFloat(this.state.selectedActiveBidRepairPrice.replace('$','')).toFixed(2).toString()),
          customerID: this.state.selectedActiveBidCustomer.id,
          agingValue: this.state.selectedActiveBidAgingValue.toString(),
        })
      });

      let result = await res.json();
      if (result.success) {
        alertService.success("Successfully submitted changes to the selected bid.");
        this.getBids(0, 10, ["", ""])
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    }
    catch (e) {
      console.log(e);
    }
  }

  async removeLostBid(){
    try{
      let res = await fetch("/removeLostBid", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bidID: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].id,
        })
      });

      let result = await res.json();
      if (result.success) {
        alertService.success("Successfully removed lost bid.");
        this.setInputValue("filter1","")
        this.setInputValue("filter2",false)
        this.applyFilter()
        //window.location.reload(true);
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    }
    catch (e) {
      console.log(e);
    }
  }

  async submitUnitsToExistingContract(element){//Async function for adding individual unit to an existing contract
    try{
      let res = await fetch("/submitUnitsToExistingContract", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contractID: this.state.contractsList[this.state.selectedContractIndex].id,
          unitToAdd: element,
        })
      });

      let result = await res.json();
      if (result.success) {
        this.setInputValue("bidSubmissionSuccessOpen", true);
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    }
    catch (e) {
      console.log(e);
    }
  }
  
  async submitNewBid(){
    //Check required fields
    let bidOkay = true
    if (this.state.newActiveBidName === "" || !this.state.newActiveBidName){
      alertService.error("Please add a name for this new bid.")
      bidOkay = false
    } 

    if (this.state.newActiveBidCorporateEntity === "" || !this.state.newActiveBidCorporateEntity){
      alertService.error("Please assign a corporate entity for this new bid.")
      bidOkay = false
    } 
    
    if (this.state.newActiveBidCustomerName === "" || !this.state.newActiveBidCustomerName){
      alertService.error("Please enter customer name for this new bid.")
      bidOkay = false
    }
    
    if ((this.state.newActiveBidJobType === "" || !this.state.newActiveBidJobType) && this.state.newHistoricalBid === false && !this.state.addToExistingContract){
      alertService.error("Please enter job type for this new bid.")
      bidOkay = false
    }
    
    if ((this.state.newActiveBidCurrencyType === "" || !this.state.newActiveBidCurrencyType) && this.state.newHistoricalBid === false && !this.state.addToExistingContract){
      alertService.error("Please enter currency type for this new bid.")
      bidOkay = false
    } 
    
    if (bidOkay === true) {
      //For a historical bid submission
      if (this.state.newHistoricalBid === true){
        let newHistoricalBidID
        try{
          let res = await fetch("/submitHistoricalBid", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              customerName: this.state.newActiveBidCustomerName.replace("'","''"),
              corporateEntity: this.state.newActiveBidCorporateEntity,
              TAT: this.state.newActiveBidTAT,
              jobType: this.state.newActiveBidJobType===""?"Replacement":this.state.newActiveBidJobType,
              warrantyPeriod: this.state.newActiveBidWarranty,
              name: this.state.newActiveBidName.replace("'","''"),
              repairPrice: '$'+parseFloat(this.state.newActiveBidRepairPrice.replace('$','')).toFixed(2).toString(),
              NTFPrice: '$'+parseFloat(this.state.newActiveBidNTFPrice.replace('$','')).toFixed(2).toString(),
              testOnlyPrice: '$'+parseFloat(this.state.newActiveBidTestOnlyPrice.replace('$','')).toFixed(2).toString(),
              currencyType: this.state.newActiveBidCurrencyType===""?"CAD":this.state.newActiveBidCurrencyType,
              agingValue: this.state.newActiveBidAgingValue.toString(),
            })
          });
  
          let result = await res.json();
          console.log(result)
          if (result.success === true) {
            this.setInputValue("bidSubmissionSuccessOpen", true);
            newHistoricalBidID = result.contractID
          } else if (result && result.success === false) {}
        }
        catch (e) {
          console.log(e);
        }

        this.state.bidUnitsList.forEach(element => {
          this.submitHistoricalBidUnits(element, newHistoricalBidID)
        });

      } else if (this.state.addToExistingContract) {
        //For adding units to an existing contract
        this.state.bidUnitsList.forEach(element => {
          this.submitUnitsToExistingContract(element)
        });
      } else {
        //For submitting a brand new bid.
        let newBidID
        try{
          let res = await fetch("/submitNewBidDetails", {
            method: "post",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              customerName: this.state.newActiveBidCustomerName.replace("'","''"),
              corporateEntity: this.state.newActiveBidCorporateEntity,
              TAT: this.state.newActiveBidTAT,
              jobType: this.state.newActiveBidJobType,
              warrantyPeriod: this.state.newActiveBidWarranty,
              name: this.state.newActiveBidName.replace("'","''"),
              repairPrice: '$'+parseFloat(this.state.newActiveBidRepairPrice.replace('$','')).toFixed(2).toString(),
              NTFPrice: '$'+parseFloat(this.state.newActiveBidNTFPrice.replace('$','')).toFixed(2).toString(),
              testOnlyPrice: '$'+parseFloat(this.state.newActiveBidTestOnlyPrice.replace('$','')).toFixed(2).toString(),
              currencyType: this.state.newActiveBidCurrencyType,
              agingValue: this.state.newActiveBidAgingValue.toString(),
            })
          });
  
          let result = await res.json();
          if (result.success) {
            this.setInputValue("bidSubmissionSuccessOpen", true);
            newBidID = result.contractID
          } else if (result && result.success === false) { }
        }
        catch (e) {
          console.log(e);
        }

        this.state.bidUnitsList.forEach(element => {
          this.submitNewBidUnits(element, newBidID)
        });
      }
    }
  }

  async submitNewBidUnits(element, newBidID){
    try{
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
          price: '$'+parseFloat(element['Price'].replace('$','')).toFixed(2).toString(),
          hardwareRevision: element['Hardware Revision'].replace("'","''"),
          softwareRevision: element['Software Revision'].replace("'","''"),
          currencyType: element['Currency Type'],
          TAT: element['TAT'],
          status: "New Bid",
          alternativeReplacements: element['Alternate Replacement (SKU)'].split(", "),
          requiredStockLevel: element['Required Stock Level'],
          restockLevel: element['Restock Level'],
          subCoVendor: element['SubCo Vendor']?element['SubCo Vendor']:"",
          bidID: newBidID,
        })
      });

      let result = await res.json();
      if (result.success) {} else if (result && result.success === false) {}
    }
    catch (e) {
      console.log(e);
    }
  }

  async submitHistoricalBidUnits(element, newHistoricalBidID){
    try{
      let res = await fetch("/submitHistoricalBidUnits", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: element['SKU'],
          bidID: newHistoricalBidID,
          //clei: element['CLEI7'],
          jobType: element['Job Type'],
          price: '$'+parseFloat(element['Price'].replace('$','')).toFixed(2).toString(),
          hardwareRevision: element['Hardware Revision'].replace("'","''"),
          softwareRevision: element['Software Revision'].replace("'","''"),
          currencyType: element['Currency Type'],
          TAT: element['TAT'],
          status: element['Status'],
          bidWinner: element['Bid Winner'].replace("'","''"),
          //winningPrice: element['Winning Bid Price'],
        })
      });

      let result = await res.json();
      if (result.success) {} else if (result && result.success === false) {}
    }
    catch (e) {
      console.log(e);
    }
  }

  async newPriceForAllBidRows(){
    try{
      let res = await fetch("/newPriceForAllBidRows", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          selectedPrice: '$'+parseFloat(this.state.selectedPriceForSKU.replace('$','')).toFixed(2).toString(),
          bidID: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].id,
        })
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success("Successfully updated the price for all of the bid rows.")
        this.getBids(0, 10, ["", ""])
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    }
    catch (e) {
      console.log(e);
    }
  }

  async newPriceForSKUFamily(){
    try{
      let res = await fetch("/newPriceForSKUFamily", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          selectedPrice: '$'+parseFloat(this.state.selectedPriceForSKU.replace('$','')).toFixed(2).toString(),
          sku: this.state.selectedActiveBidProductIndex!==-1?this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions[this.state.selectedActiveBidProductIndex].productRevision.productRevisionDetails.sku
          :this.state.selectedActiveBidNewSKU.sku,
          clei: this.state.selectedActiveBidProductIndex!==-1?this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions[this.state.selectedActiveBidProductIndex].productRevision.productRevisionDetails.clei
          :this.state.selectedActiveBidNewSKU.clei,
          nsn: this.state.selectedActiveBidProductIndex!==-1?this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions[this.state.selectedActiveBidProductIndex].productRevision.productRevisionDetails.nsn
          :this.state.selectedActiveBidNewSKU.nsn,
        })
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success("Successfully updated the price for all bid rows associated with this SKU family.")
        this.getBids(0, 10, ["", ""])
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    }
    catch (e) {
      console.log(e);
    }
  }

  async saveBidRowUpdates(){
    if (
      (this.state.selectedActiveBidProductIndex === -1 && this.state.selectedActiveBidNewSKU.sku === "") ||
      !this.state.selectedActiveBidName ||
      !this.state.selectedActiveBidCorporateEntity ||
      !this.state.selectedActiveBidCustomer ||
      !this.state.selectedActiveBidTAT ||
      !this.state.selectedActiveBidWarranty ||
      this.state.selectedActiveBidID === "" ||
      this.state.selectedActiveBidName === "" ||
      this.state.selectedActiveBidCorporateEntity === "" ||
      this.state.selectedActiveBidCustomer === {} ||
      this.state.selectedActiveBidTAT === "" ||
      this.state.selectedActiveBidWarranty === ""
    ) {
      alertService.error(
        "Missing Info. Please ensure you have filled in all the details before saving."
      );
      return;
    }

    try{
      let res = await fetch("/saveBidRowUpdates", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: this.state.selectedActiveBidProductID,
          tat: this.state.selectedActiveBidProductTAT,
          price: '$'+parseFloat(this.state.selectedActiveBidProductPrice.replace('$','')).toFixed(2).toString(),
          status: this.state.selectedActiveBidProductStatus,
          currencyType: this.state.selectedActiveBidProductCurrencyType,
          hardwareRevision: this.state.selectedActiveBidProductHardwareRevision.replace("'","''"),
          softwareRevision: this.state.selectedActiveBidProductSoftwareRevision.replace("'","''"),
          alternatives: this.state.selectedActiveBidProductAlternatives,
          requiredStockLevel: this.state.selectedActiveBidProductRequiredStockLevel,
          restockLevel: this.state.selectedActiveBidProductRestockLevel,
          formerJobType: this.state.selectedActiveBidProductFormerJobType,
          jobType: this.state.selectedActiveBidProductJobType,
          bidID: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].id,
          revID: this.state.selectedActiveBidProductIndex !== -1?this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions[this.state.selectedActiveBidProductIndex].productRevision.revID
          :this.state.selectedActiveBidNewSKU.revision_id,
          ottawaStatus: this.state.selectedActiveBidProductEnablementStatusOttawa,
          dallasStatus: this.state.selectedActiveBidProductEnablementStatusDallas,
          winner: this.state.selectedActiveBidProductWinningBidder.replace("'","''"),
          winningBidPrice: this.state.selectedActiveBidProductWinningBidder === ""?('$'+parseFloat(this.state.selectedActiveBidProductWinningBidPrice.replace('$','')).toFixed(2).toString())
          :('$'+parseFloat(this.state.selectedActiveBidProductPrice.replace('$','')).toFixed(2).toString()),
        })
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success("Successfully updated this bid row.");
        this.closeActiveBidProduct()
        this.getBids(0, 10, ["", ""])
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    }
    catch (e) {
      console.log(e);
    }
  }

  async moveBidRowsToRenHouse(){
    try{
      let res = await fetch("/moveBidRowsToRenHouse", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rows: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].productRevisions,
          winner: this.state.selectedActiveBidProductWinningBidder.replace("'","''"),
          winningBidPrice: this.state.selectedActiveBidProductWinningBidder === ""?'$'+parseFloat(this.state.selectedActiveBidProductWinningBidPrice.replace('$','')).toFixed(2).toString()
          :'$'+parseFloat(this.state.selectedActiveBidProductPrice.replace('$','')).toFixed(2).toString(),
          bidID: this.state.filteredActiveBids[this.state.selectedActiveBidIndex].id,
        })
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success("Successfully marked associated bid rows as lost.");
        this.removeLostBid()
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    }
    catch (e) {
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
    return (
      <div className="app">
        <div className="container2">
          <Box flexDirection="column" display="flex" width="100%">
            <Collapsible
              closedContainerClass="box stretch"
              closed={
                <div className="grid2by2">
                  <h2>Active Bids</h2>

                  <div className="centered">
                    {" "}
                    <i className="fas fa-plus"></i>{" "}
                  </div>
                </div>
              }
              containerClass="transparent box stretch"
              open={
                <div>
                  <strong>Filter:</strong><br/><br/>
                  <Box display="flex" flexDirection="row">
                    <Box>
                      <TextBox
                        name="filter1"
                        type="text"
                        label="Customer Name"
                        value={this.state.filter1?this.state.filter1:""}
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
                  <Grid>
                    <Box display="flex" flexDirection="row" justifyContent="space-between">
                      <h3>Active Bids:</h3>
                    </Box>
                    <TableControlled
                      columns={this.state.activeBidsColumns}
                      data={this.state.filteredActiveBids}
                      fetchData={(pageIndex, pageSize, filters) => {
                        this.getBids(pageIndex, pageSize, filters)
                      }}
                      pageSize={this.state.bidsPageSize}
                      pageCount={this.state.bidsPageCount}
                      filters={[
                        this.state.filter1,
                        this.state.filter2,
                      ]}
                      loading={this.state.loadingBidsTable}
                      getRowProps={(row) => ({
                        className: "clickable",
                        onClick: () => {
                          this.updateBid(row.index);
                          this.setInputValue("tabIndex", 2);
                        },
                      })}
                    />
                  </Grid>
                </div>
              }
            />

            <Collapsible
              closedContainerClass="box stretch"
              closed={
                <div className="grid2by2">
                  <h2>Add Bid</h2>

                  <div className="centered">
                    {" "}
                    <i className="fas fa-plus"></i>{" "}
                  </div>
                </div>
              }
              containerClass="transparent box stretch"
              open={this.state.newBidOpen?
                <div>
                  <Box display="flex" flexDirection="column">
                    <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">{this.state.newHistoricalBid?
                      <h4>Historical Data Upload</h4>
                      :<Box>
                        <Box paddingX={10}>{this.state.addToExistingContract === true?<h3>New Units for Existing Contract</h3>:<h3>New Bid</h3>}</Box>
                        <FormControlLabel
                          disabled={false}
                          control={
                          <RedCheckBox
                            onChange={this.handleInputChange}
                            checked={this.state.addToExistingContract}
                            name="addToExistingContract"
                          />
                          }
                          label={"Add Units to Existing SLA?"}
                        />
                        {this.state.addToExistingContract?
                        <Box p={2}>
                          <span>Select SLA:</span>
                          <DropdownList
                            containerClassName="dropdown-list"
                            filter
                            data={this.state.contractNamesList}
                            value={this.state.contractNamesList[this.state.selectedContractIndex]}
                            onChange={(val) => {
                              this.selectContract(this.state.contractNamesList.indexOf(val))
                            }}
                          />
                        </Box>
                        :<></>}
                      </Box>}
                    </Box>
                    
                    {this.state.addToExistingContract?<></>
                    :<Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                      <Box p={1} display="flex" flexDirection="column">
                        <span>Customer Name*:</span>
                        <DropdownList
                          containerClassName="dropdown-list"
                          filter
                          allowCreate="onFilter"
                          onCreate={(customer) => this.handleCustomerCreate(customer)}
                          data={this.state.allCustomers}
                          value={this.state.newActiveBidCustomerName}
                          onChange={(val) => {
                            this.setInputValue("newActiveBidCustomerName", val)
                            this.setState({
                              newActiveBidCustomerName: val,
                            }, () => {
                              this.getAgingValueForCustomer(this.state.newActiveBidCustomerName, true)
                            })
                          }}
                        />
                      </Box>
                      <Box p={2} display="flex" flexDirection="column">
                        <TextBox
                          required
                          label="Bid Name"
                          type="text"
                          value={this.state.newActiveBidName}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("newActiveBidName", value);
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={1} display="flex" flexDirection="column">
                        <span>Corporate Entity*:</span>
                        <DropdownList
                          containerClassName="dropdown-list"
                          data={this.state.allCorporateEntities.map(entity => entity.name)}
                          value={this.state.newActiveBidCorporateEntity}
                          onChange={(val) => this.setInputValue("newActiveBidCorporateEntity", val)}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          label="Default TAT"
                          type="text"
                          value={this.state.newActiveBidTAT}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("newActiveBidTAT", value);
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          label="Aging Value (in days)"
                          type="number"
                          value={this.state.newActiveBidAgingValue}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("newActiveBidAgingValue", value);
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          label="Default Repair Price"
                          type="text"
                          value={this.state.newActiveBidRepairPrice!==""?this.state.newActiveBidRepairPrice:""}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("newActiveBidRepairPrice", '$'+parseFloat(value.replace('$','')).toFixed(2).toString());
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          label="Default No Trouble Found Price"
                          type="text"
                          value={this.state.newActiveBidNTFPrice!==""?this.state.newActiveBidNTFPrice:""}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("newActiveBidNTFPrice", '$'+parseFloat(value.replace('$','')).toFixed(2).toString());
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          label="Default Test Only Price"
                          type="text"
                          value={this.state.newActiveBidTestOnlyPrice!==""?this.state.newActiveBidTestOnlyPrice:""}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("newActiveBidTestOnlyPrice", '$'+parseFloat(value.replace('$','')).toFixed(2).toString());
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <TextBox
                          label="Warranty Period"
                          type="text"
                          value={(this.state.newActiveBidWarranty!==-1 && this.state.newActiveBidWarranty)?this.state.newActiveBidWarranty.toString():""}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("newActiveBidWarranty", parseInt(value));
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                      <Box p={2}>
                        <span>Default Job Type*:</span>
                        <DropdownList
                          containerClassName="dropdown-list"
                          value={this.state.newActiveBidJobType}
                          data={this.state.allJobs}
                          onChange={(val) => this.setInputValue("newActiveBidJobType", val)}
                        />
                      </Box>
                      <Box p={2}>
                        <span>Default Currency Type*:</span>
                        <DropdownList
                          containerClassName="dropdown-list"
                          value={this.state.newActiveBidCurrencyType}
                          data={this.state.allCurrencies}
                          onChange={(val) => this.setInputValue("newActiveBidCurrencyType", val)}
                        />
                      </Box>
                    </Box>}
                    
                    <Box display="flex" flexDirection="row" justifyContent="center" flexWrap="wrap">
                      <div className="mb-3">
                        <label htmlFor="formFile" className="form-label">
                          Select & upload a bid sheet:
                        </label>
                        <input
                          className="form-control"
                          type="file"
                          id="formFile"
                          onChange={(event) =>
                            this._isMounted && this.setState(
                              {
                                BidSheetToUpload: event.target.files[0],
                                bidLoadingProgressValue: 0,
                                bidLoadingCurrentIndex: 0,
                              }
                            )
                          }
                        />
                      </div>
                      <Box p={2}>
                        <SubmitButton
                          disabled={this.state.disableContinueBidScan}
                          text={this.state.bidLoadingProgressValue===0?"Scan Bid Spreadsheet":"Continue Scan of Uploaded File"}
                          onClick={() => this.HandleUploadBidSheet()}
                        />
                      </Box>
                      <Box p={2}>
                        <SubmitButton
                          text="Download Sample Bid Spreadsheet"
                          onClick={() => this.downloadSampleSheet()}
                        />
                      </Box>
                    </Box>
                    <Box p={1}>
                      <SubmitButton
                        disabled={this.state.disabledSheetUpload}
                        text="Save"
                        onClick={() => {
                          this.submitNewBid()
                          this.setInputValue("showCustomerLink", true)
                          this.setInputValue("disabledSheetUpload",true)
                        }}
                      />
                    </Box>
                    {this.state.showCustomerLink===true?
                    <Box p={1}>
                      <SubmitButton
                        text={"View Customer Interface for " + this.state.newActiveBidCustomerName}
                        onClick={() => this.goToCustomer()}
                      />
                    </Box>:<></>}
                    <Box p={1}>
                      <SubmitButton
                        text="Close"
                        onClick={() => {
                          this.closeActiveBid()
                        }}
                      />
                    </Box>
                  </Box>
                </div>:<Box padding={2}>
                  <Box p={2}>
                    <SubmitButton
                      text="Historical"
                      onClick={() => {
                        this.setInputValue('tabIndex', 1)
                        this.setInputValue('newBidOpen', true)
                        this.setInputValue('newHistoricalBid', true)
                        this.setInputValue('newBidPopUpOpen', false)
                      }}
                    />
                  </Box>
                  <Box p={2}>
                    <SubmitButton
                      text="New"
                      onClick={() => {
                        this.setInputValue('tabIndex', 1)
                        this.setInputValue('newBidOpen', true)
                        this.setInputValue('newHistoricalBid', false)
                        this.setInputValue('newBidPopUpOpen', false)
                      }}
                    />
                  </Box>
                </Box>}
              />
            </Box>
            
            <PopUp
              openStateVariable={this.state.bidUploadingInProgress}
              disableDefaultPopupExit={true}
              onCloseFunction={()=>{this.setInputValue("bidUploadingInProgress",false)}}
              largeScreen={this.state.largeScreen}
              dialogContent={
                <Box justifyContent="space-between" display="flex" flexDirection="row">
                    <Box>
                      <CircularProgressWithLabel color='secondary' size={160} value={this.state.bidLoadingProgressValue}/>
                    </Box>
                    <Box p={8}>
                      <SubmitButton
                        onClick={() => {
                          this.state.bidsSheetWorker.terminate()
                          this.setInputValue("bidUploadingInProgress", false)
                          this.setInputValue('existingUnitInContractPopUp', false)
                          this.setInputValue("bidsOkay",false)
                          this.setInputValue("bidLoadingProgressValue", 0)
                        }}
                        text="Cancel Upload"
                      />
                    </Box>
                </Box>
              }
            />
            <PopUp
              openStateVariable={this.state.bidSubmissionSuccessOpen}
              onCloseFunction={()=>{this.setInputValue("bidSubmissionSuccessOpen",false)}}
              largeScreen={this.state.largeScreen}
              dialogContent={
                <>
                  <Box p={2}>
                  {this.state.newHistoricalBid?<h4>Successfully submitted the historical bid</h4>:<h4>Successfully submitted the new bid</h4>}
                  </Box>
                  <Box p={2}>
                    <SubmitButton
                      text="OK"
                      onClick={() => {
                        this.setInputValue('bidSubmissionSuccessOpen', false)
                        this.getBids(0, 10, ["", ""])
                        this.setInputValue('tabIndex', 1)
                      }}
                    />
                  </Box>
                </>
              }
            />
            <PopUp
              openStateVariable={this.state.showBidEditMenu}
              onCloseFunction={()=>{this.setInputValue("showBidEditMenu",false)}}
              largeScreen={this.state.largeScreen}
              dialogContent={
              <>
                <Box display="flex" flexDirection="column">
                  <Box display="flex" flexDirection="row" justifyContent="space-around">
                    <Box p={2} display="flex" flexDirection="column">
                      <h3>Customer Name: </h3><a className="customerLink" onClick={() => this.goToCustomer()}>{this.state.selectedActiveBidCustomer.name}</a>
                    </Box>
                    <Box p={2} display="flex" flexDirection="column">
                      <h3>Bid Name: </h3>{this.state.selectedActiveBidName}
                    </Box>
                  </Box>

                  <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                    <Box p={2}>
                      <TextBox
                        required
                        label="Default TAT"
                        type="text"
                        value={(this.state.selectedActiveBidTAT!==-1 && this.state.selectedActiveBidTAT)?this.state.selectedActiveBidTAT:null}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidTAT", value);
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2}>
                      <TextBox
                        required
                        label="Aging Value (in days)"
                        type="text"
                        value={this.state.selectedActiveBidAgingValue}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidAgingValue", value);
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2}>
                      <TextBox
                        required
                        label="Default Repair Price"
                        type="text"
                        value={this.state.selectedActiveBidRepairPrice!==""?this.state.selectedActiveBidRepairPrice:""}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidRepairPrice", '$'+parseFloat(value.replace('$','')).toFixed(2).toString());
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2}>
                      <TextBox
                        required
                        label="Default No Trouble Found Price"
                        type="text"
                        value={this.state.selectedActiveBidNTFPrice!==""?this.state.selectedActiveBidNTFPrice:""}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidNTFPrice", '$'+parseFloat(value.replace('$','')).toFixed(2).toString());
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2}>
                      <TextBox
                        required
                        label="Default Test Only Price"
                        type="text"
                        value={this.state.selectedActiveBidTestOnlyPrice!==""?this.state.selectedActiveBidTestOnlyPrice:""}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidTestOnlyPrice", '$'+parseFloat(value.replace('$','')).toFixed(2).toString());
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2}>
                      <TextBox
                        label="Warranty Period"
                        type="text"
                        value={(this.state.selectedActiveBidWarranty!==-1 && this.state.selectedActiveBidWarranty)?this.state.selectedActiveBidWarranty.toString():""}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidWarranty", parseInt(value));
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2}>
                      <span>Corporate Entity*:</span>
                      <DropdownList
                        value={this.state.selectedActiveBidCorporateEntity}
                        data={this.state.allCorporateEntities.map(entity => entity.name)}
                        onChange={(val) => {
                          this.setInputValue("selectedActiveBidCorporateEntity", val)
                        }}
                      />
                    </Box>
                    <Box p={2}>
                      <span>Default Job Type*:</span>
                      <DropdownList
                        value={this.state.selectedActiveBidJobType}
                        data={this.state.allJobs}
                        onChange={(val) => {
                          this.setInputValue("selectedActiveBidJobType", val)
                        }}
                      />
                    </Box>
                    <Box p={2}>
                      <span>Default Currency Type*:</span>
                      <DropdownList
                        value={this.state.selectedActiveBidCurrencyType}
                        data={this.state.allCurrencies}
                        onChange={(val) => this.setInputValue("selectedActiveBidCurrencyType", val)}
                      />
                    </Box>
                  </Box>
                  <br/>
                  {this.state.largeScreen?<Box display="flex" flexDirection={this.state.largeScreen?"row":"column"} justifyContent="space-between">
                    <h3>Products / SKUs:</h3>
                    <SubmitButton
                      text="Bid Won"
                      onClick={() => {
                        this.verifyNewContract();
                      }}
                    />
                    <SubmitButton
                      text="Bid Lost"
                      onClick={() => {
                        this.setInputValue("showBidLostPopUp",true);
                      }}
                    />
                    <SubmitButton
                      text="Add Row"
                      onClick={() => {
                        this.setInputValue("showAddNewSKUPopUp",true);
                      }}
                    />
                  </Box>:<Box display="flex" flexDirection={this.state.largeScreen?"row":"column"} justifyContent="space-between">
                    <SubmitButton
                      text="Bid Won"
                      onClick={() => {
                        this.verifyNewContract();
                      }}
                    />
                    <SubmitButton
                      text="Bid Lost"
                      onClick={() => {
                        this.setInputValue("showBidLostPopUp",true);
                      }}
                    />
                    <SubmitButton
                      text="Add Row"
                      onClick={() => {
                        this.setInputValue("showAddNewSKUPopUp",true);
                      }}
                    />
                    <h3>Products / SKUs:</h3>
                  </Box>}
                  <br/>

                  <Box p={2} display="flex" flexDirection="row" justifyContent="space-around">
                    <h5>SKU Filter:</h5>
                    <Box width={200}>
                      <DropdownList
                        filter
                        data={this.state.allSKUs.map((item) => {return item.sku})}
                        value={this.state.selectedActiveBidProductSKUFilter}
                        onChange={(val) => {
                          let filteredRevs = []
                          this.state.selectedActiveBidProductRevisionsFiltered.forEach(rev => {
                            if ((rev.productRevision?rev.productRevision.productRevisionDetails.sku:"") === val){
                              filteredRevs.push(rev)
                            }
                          })
                          this.setState({
                            selectedActiveBidProductRevisionsFiltered: filteredRevs,
                            selectedActiveBidProductSKUFilter: val
                          })
                        }}
                      />
                    </Box>
                  </Box>                
                  <SubmitButton
                    text="Download Data"
                    disabled={this.state.buttonDisabled}
                    onClick={() => {
                      this.DownloadBidAsExcel();
                    }}
                  />
                  <Table
                    deleteFunction={this.removeProductFromBidConfirmation}
                    columns={this.state.bidTableColumns}
                    data={this.state.selectedActiveBidProductRevisionsFiltered}
                    getRowProps={(row) => {
                      if (row.original.productRevision?row.original.productRevision.subCoPrice:null){
                        let price = parseFloat(row.original.price.replace("$",""))
                        let subCoPrice = parseFloat(row.original.productRevision.subCoPrice.replace("$",""))
                        if (price <= 1.3*subCoPrice && price >= 0.7*subCoPrice ){
                          return({
                            className: "red",
                            onClick: () => {
                              this.setInputValue('showBidRowEditMenu', true);
                              this.setInputValue('tabIndex', 3);
                              this.updateBidRow(row.index);
                            },
                          })
                        } else {
                          return ({
                            className: "clickable",
                            onClick: () => {
                              this.setInputValue('showBidRowEditMenu', true);
                              this.setInputValue('tabIndex', 3);
                              this.updateBidRow(row.index);
                            },
                          })
                        } 
                      } else {
                        return ({
                          className: "clickable",
                          onClick: () => {
                            this.setInputValue('showBidRowEditMenu', true);
                            this.setInputValue('tabIndex', 3);
                            this.updateBidRow(row.index);
                          },
                        })
                      }
                    }}
                  ></Table>

                  <SubmitButton text="Submit Changes To Bid" onClick={() => {
                    this.submitChangesToBid();
                    this.closeActiveBid()
                    this.getBids(0, 10, ["", ""])
                  }}/>

                  <SubmitButton
                    text="Close"
                    disabled={false}
                    onClick={() => {
                      this.closeActiveBid()
                    }}
                  />
                </Box>
              </>
              }
            />
            <PopUp
              openStateVariable={this.state.confirmBidLostPopUp}
              onCloseFunction={()=>{
                this.setInputValue('confirmBidLostPopUp', false)
              }}
              title="Are you sure you want to mark the entire bid as failed?"
              largeScreen={this.state.largeScreen}
              dialogContent={
                <>
                  <Box p={2}>
                    <Tooltip disableFocusListener title="YES">
                      <CheckCircleIcon fontSize="large" onClick={() =>{
                        this.submitChangesToBid()
                        this.moveBidRowsToRenHouse()
                        this.setInputValue("confirmBidLostPopUp",false)
                        //this.getBids(0, 10, ["", ""]);
                        this.setInputValue("tabIndex", 0)
                      }}/>
                    </Tooltip>
                  </Box>
                  <Box p={2}>
                    <Tooltip disableFocusListener title="NO">
                      <CancelIcon fontSize="large" onClick={() => {
                        this.setInputValue("confirmBidLostPopUp",false)
                      }}/>
                    </Tooltip>
                  </Box>
                </>
              }
            />
            <PopUp
              openStateVariable={this.state.showBidWonPopUp}
              onCloseFunction={()=>{
                this.setInputValue('showBidWonPopUp', false)
              }}
              largeScreen={this.state.largeScreen}
              dialogContent={
                <>
                  <Box p={2}>
                    <TextBox
                      required
                      label="Start Date"
                      type="text"
                      value={this.state.newContractStartDate!==""?this.state.newContractStartDate:""}
                      onChange={event => {
                        const { value } = event.target;
                        this.setInputValue("newContractStartDate", value);
                      }}
                      onKeyDown={(e) => {}}
                    />
                  </Box>
                  <Box p={2}>
                    <TextBox
                      required
                      placeholder="YYYY-MM-DD"
                      label="End Date"
                      type="text"
                      value={this.state.newContractEndDate!==""?this.state.newContractEndDate:""}
                      onChange={event => {
                        const { value } = event.target;
                        this.setInputValue("newContractEndDate", value);
                      }}
                      onKeyDown={(e) => {}}
                    />
                  </Box>
                  <Box p={2}>
                    <SubmitButton
                      text="Save"
                      onClick={() => {
                        this.setInputValue('tabIndex',0)
                        this.submitBidAsContract()
                        this.setInputValue('showBidWonPopUp', false)
                      }}
                    />
                  </Box>
                  <Box p={2}>
                    <SubmitButton
                      text="Cancel"
                      onClick={() => {
                        this.setInputValue('showBidWonPopUp', false)
                      }}
                    />
                  </Box>
                </>
              }
            />
            <PopUp
              openStateVariable={this.state.showBidLostPopUp}
              onCloseFunction={()=>{
                this.setInputValue('showBidLostPopUp', false)
              }}
              largeScreen={this.state.largeScreen}
              dialogContent={
                <>
                  <Box p={2}>
                    <TextBox
                      required
                      label="Winning Bidder"
                      type="text"
                      value={this.state.selectedActiveBidWinningBidder!==""?this.state.selectedActiveBidWinningBidder:""}
                      onChange={event => {
                        const { value } = event.target;
                        this.setInputValue("selectedActiveBidWinningBidder", value);
                      }}
                      onKeyDown={(e) => {}}
                    />
                  </Box>
                  {/*<Box p={2}>
                    <TextBox
                      required
                      label="Winning Bid Price"
                      type="text"
                      value={this.state.selectedActiveBidWinningBidPrice!==""?this.state.selectedActiveBidWinningBidPrice:""}
                      onChange={event => {
                        const { value } = event.target;
                        this.setInputValue("selectedActiveBidWinningBidPrice", value);
                      }}
                      onKeyDown={(e) => {}}
                    />
                  </Box>*/}
                  <Box p={2}>
                    <SubmitButton
                      text="Save"
                      onClick={() => {
                        this.setInputValue('showBidLostPopUp', false)
                        this.setInputValue("confirmBidLostPopUp", true)
                      }}
                    />
                  </Box>
                  <Box p={2}>
                    <SubmitButton
                      text="Cancel"
                      onClick={() => {
                        this.setInputValue('showBidLostPopUp', false)
                      }}
                    />
                  </Box>
                </>
              }
            />
            <PopUp
              openStateVariable={this.state.openDeleteProductConfirmPopup}
              onCloseFunction={()=>{
                this.setInputValue('openDeleteProductConfirmPopup', false)
              }}
              title="Are you sure?"
              largeScreen={this.state.largeScreen}
              dialogContent={
                <>
                  <Box p={2}>
                    <Tooltip disableFocusListener title="YES">
                      <CheckCircleIcon fontSize="large" onClick={() =>{
                        this.setInputValue('openDeleteProductConfirmPopup', false);
                        this.removeThisProductFromBid();
                      }}/>
                    </Tooltip>
                  </Box>
                  <Box p={2}>
                    <Tooltip disableFocusListener title="NO">
                      <CancelIcon fontSize="large" onClick={() => {
                        this.setInputValue('openDeleteProductConfirmPopup', false)
                      }}/>
                    </Tooltip>
                  </Box>
                </>
              }
            />
            <PopUp
              openStateVariable={this.state.showAddNewSKUPopUp}
              onCloseFunction={()=>{this.setInputValue('showAddNewSKUPopUp', false)}}
              title="Search and select a SKU:"
              largeScreen={this.state.largeScreen}
              dialogContent={
                <Box p={5} display="flex" justifyContent="space-around" flexDirection={this.state.largeScreen?"row":"column"}>
                  <Box p={4} width={200}>
                    <DropdownList
                      filter
                      allowCreate="onFilter"
                      onCreate={(sku) => {this.handleSKUCreate(sku)}}
                      data={this.state.allSKUs.map((item) => {return item.sku})}
                      value={this.state.selectedActiveBidNewSKU.sku}
                      onChange={(val) => this.setInputValue("selectedActiveBidNewSKU", this.state.allSKUs[this.state.allSKUs.map((item) => {return item.sku}).indexOf(val)])}
                    />
                  </Box>

                  <Box p={2}>
                    <SubmitButton
                      text="Select SKU"
                      onClick={() => {
                        this.setInputValue("showAddNewSKUPopUp",false);
                        this.setInputValue("tabIndex",3);
                        this.setInputValue('showBidRowEditMenu', true);
                      }}
                    />
                  </Box>
                </Box>
              }
            />
            <PopUp
              openStateVariable={this.state.showBidRowEditMenu}
              onCloseFunction={()=>{this.setInputValue('showBidRowEditMenu', false)}}
              largeScreen={this.state.largeScreen}
              dialogContent={
                <Box display="flex" flexDirection="column">
                  <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                    <Box p={2} display="flex" flexDirection="column">
                      <h3>Customer Name: </h3><a className="customerLink" onClick={() => this.goToCustomer()}>{this.state.selectedActiveBidCustomer.name}</a>
                    </Box>
                    <Box p={2} display="flex" flexDirection="column">
                      <h3>Bid Name: </h3>{this.state.selectedActiveBidName}
                    </Box>
                    <Box p={2} display="flex" flexDirection="column">
                      <h3>SKU / CLEI / NATO Stock Number: </h3>
                      {this.state.selectedActiveBidProductSKU!==""?this.state.selectedActiveBidProductSKU:
                      (this.state.selectedActiveBidProductCLEI!==""?this.state.selectedActiveBidProductCLEI:
                      (this.state.selectedActiveBidProductNSN!==""?this.state.selectedActiveBidProductNSN:""))}
                    </Box>
                    <Box p={2} display="flex" flexDirection="column">
                      <h3>Platform: </h3>{this.state.selectedActiveBidProductPlatform}
                    </Box>
                  </Box>
                  <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                    <Box p={2}>
                      <TextBox
                        required
                        label="TAT"
                        type="number"
                        value={this.state.selectedActiveBidProductTAT}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidProductTAT", value);
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2}>
                      <TextBox
                        required
                        label="Price"
                        type="text"
                        value={this.state.selectedActiveBidProductPrice!==""?this.state.selectedActiveBidProductPrice:""}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidProductPrice", '$'+parseFloat(value.replace('$','')).toFixed(2).toString());
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2}>
                      <TextBox
                        label="Shipping Cost"
                        type="text"
                        value={this.state.selectedActiveBidProductShippingCost!==""?this.state.selectedActiveBidProductShippingCost:""}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidProductShippingCost", '$'+parseFloat(value.replace('$','')).toFixed(2).toString());
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2}>
                      <TextBox
                        label="Kitting Fee"
                        type="text"
                        value={this.state.selectedActiveBidProductKittingFee!==""?this.state.selectedActiveBidProductKittingFee:""}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidProductKittingFee", '$'+parseFloat(value.replace('$','')).toFixed(2).toString());
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2} width={200}>
                      <span>Job Type:</span>
                      <DropdownList
                        value={this.state.selectedActiveBidProductJobType}
                        data={this.state.allJobs}
                        onChange={(val) => {
                          this.setInputValue("selectedActiveBidProductFormerJobType", this.state.selectedActiveBidProductJobType)
                          this.setInputValue("selectedActiveBidProductJobType", val)
                        }
                      }
                      />
                    </Box>
                    <Box p={2} width={200}>
                      <span>Currency Type:</span>
                      <DropdownList
                        value={this.state.selectedActiveBidProductCurrencyType}
                        data={this.state.allCurrencies}
                        onChange={(val) => this.setInputValue("selectedActiveBidProductCurrencyType", val)}
                      />
                    </Box>
                    <Box p={2}>
                      <TextBox
                        required
                        label="Hardware Revision"
                        type="text"
                        value={this.state.selectedActiveBidProductHardwareRevision!==""?this.state.selectedActiveBidProductHardwareRevision:""}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidProductHardwareRevision", value);
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    <Box p={2}>
                      <TextBox
                        required
                        label="Software Revision"
                        type="text"
                        value={this.state.selectedActiveBidProductSoftwareRevision!==""?this.state.selectedActiveBidProductSoftwareRevision:""}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidProductSoftwareRevision", value);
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
                          defaultValue={this.state.selectedActiveBidProductAlternatives}
                          onChange={value => this.setState({selectedActiveBidProductAlternatives: value})}
                        />
                      </Box>
                    </Box>
                    <Box p={2} display="flex" flexDirection="column">
                      <Box width={200}>
                        <TextBox
                          label="Required Stock Level"
                          type="number"
                          value={this.state.selectedActiveBidProductRequiredStockLevel !== null?this.state.selectedActiveBidProductRequiredStockLevel:undefined}
                          onChange={event => {
                            const { value } = event.target;
                            this.setInputValue("selectedActiveBidProductRequiredStockLevel", value);
                          }}
                          onKeyDown={(e) => {}}
                        />
                      </Box>
                    </Box>
                    <Box p={2} display="flex" flexDirection="column">
                      <TextBox
                        label="Restock Level"
                        type="number"
                        value={this.state.selectedActiveBidProductRestockLevel !== null?this.state.selectedActiveBidProductRestockLevel:undefined}
                        onChange={event => {
                          const { value } = event.target;
                          this.setInputValue("selectedActiveBidProductRestockLevel", value);
                        }}
                        onKeyDown={(e) => {}}
                      />
                    </Box>
                    
                    <Box width={200} p={1} display="flex" flexDirection="column">
                      <span>SubCo Vendor: </span>
                      <DropdownList
                        value={this.state.selectedActiveBidProductSubCoVendor}
                        data={this.state.subCoVendors.map(vendor => vendor.name)}
                        onChange={(val) => this.setInputValue("selectedActiveBidProductSubCoVendor", val)}
                      />
                    </Box>
                    
                    <Box p={1} display="flex" flexDirection={this.state.largeScreen?"row":"column"}>
                      <Box p={2} width={200}>
                        <span>Enablement Status: </span>
                      </Box>
                      <Box width={200} p={1} display="flex" flexDirection="column">
                        <span>{this.state.selectedActiveBidProductEnablementStatusOttawa!==""?this.state.selectedActiveBidProductEnablementStatusOttawa.split(' - ')[0]:"Ottawa"}:</span>
                        <DropdownList
                          value={this.state.selectedActiveBidProductEnablementStatusOttawa!==""?this.state.selectedActiveBidProductEnablementStatusOttawa.split(' - ')[1]:""}
                          data={this.state.allEnabledStatuses}
                          onChange={(val) => this.setInputValue("selectedActiveBidProductEnablementStatusOttawa", 
                          this.state.selectedActiveBidProductEnablementStatusOttawa!==""?this.state.selectedActiveBidProductEnablementStatusOttawa.split(' - ')[0]:"Ottawa" + ' - ' + val)}
                        />
                      </Box>
                      <Box width={200} p={1} display="flex" flexDirection="column">
                        <span>{this.state.selectedActiveBidProductEnablementStatusDallas!==""?this.state.selectedActiveBidProductEnablementStatusDallas.split(' - ')[0]:"Dallas"}:</span>
                        <DropdownList
                          value={this.state.selectedActiveBidProductEnablementStatusDallas!==""?this.state.selectedActiveBidProductEnablementStatusDallas.split(' - ')[1]:""}
                          data={this.state.allEnabledStatuses}
                          onChange={(val) => this.setInputValue("selectedActiveBidProductEnablementStatusDallas",
                          this.state.selectedActiveBidProductEnablementStatusDallas!==""?this.state.selectedActiveBidProductEnablementStatusDallas.split(' - ')[0]:"Dallas" + ' - ' + val)}
                        />
                      </Box>
                    </Box>
                    
                    <Box p={1} display="flex" flexDirection="row">
                      <Box p={2} width={200}>
                        <span>Status:</span>
                        <DropdownList
                          value={this.state.selectedActiveBidProductStatus}
                          data={this.state.allBidStatuses}
                          onChange={(val) => {
                            this.setInputValue("selectedActiveBidProductStatus", val)
                            if (val.toUpperCase() === "BID LOST"){
                              this.setInputValue("enterBidWinner",true)
                            } else {
                              this.setInputValue("enterBidWinner",false)
                            }
                          }}
                        />
                      </Box>
                      {this.state.enterBidWinner?
                      <>
                        <Box p={2}>
                          <TextBox
                            required
                            label="Winning Bidder"
                            type="text"
                            value={this.state.selectedActiveBidProductWinningBidder!==""?this.state.selectedActiveBidProductWinningBidder:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedActiveBidProductWinningBidder", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>
                        {/*<Box p={2}>
                          <TextBox
                            required
                            label="Winning Bid Price"
                            type="text"
                            value={this.state.selectedActiveBidProductWinningBidPrice!==""?this.state.selectedActiveBidProductWinningBidPrice:""}
                            onChange={event => {
                              const { value } = event.target;
                              this.setInputValue("selectedActiveBidProductWinningBidPrice", value);
                            }}
                            onKeyDown={(e) => {}}
                          />
                        </Box>*/}
                      </>
                      :<></>}
                    </Box>
                  </Box>
                  <Box display="flex" flexDirection="row" justifyContent="space-around" flexWrap="wrap">
                    <Box p={2} marginTop={2}>
                      <h3>Historical SKU Price Search Filters:</h3>
                    </Box>
                    <Box p={2} width={200}>
                      <span>Job Type Filter:</span>
                      <DropdownList
                        value={this.state.selectedActiveBidProductJobTypeFilter === ""?this.state.allJobs[0]:this.state.selectedActiveBidProductJobTypeFilter}
                        data={this.state.allJobs}
                        onChange={(val) => this.setInputValue("selectedActiveBidProductJobTypeFilter", val)}
                      />
                    </Box>
                    <Box p={2} width={200}>
                      <span>Customer Name Filter:</span>
                      <DropdownList
                        value={this.state.selectedActiveBidProductCustomerFilter === ""?this.state.allCustomers[0]:this.state.selectedActiveBidProductCustomerFilter}
                        data={this.state.allCustomers}
                        onChange={(val) => this.setInputValue("selectedActiveBidProductCustomerFilter", val)}
                      />
                    </Box>
                  </Box>

                  <h4>Select a historical price for this SKU:</h4>
                  <TableControlled
                    columns={this.state.SKUcolumns}
                    data={this.state.historicalPricesForSKU}
                    fetchData={(pageIndex, pageSize, filters) => {
                      this.getHistoricalPricesForSKU(pageIndex, pageSize, filters)
                    }}
                    pageSize={this.state.pageSize}
                    pageCount={this.state.pageCount}
                    loading={this.state.loadingHistoricalSKUTable}
                    getRowProps={(row) => ({
                      className: "clickable",
                      onClick: () => {
                        this._isMounted && this.setState(
                          {
                            selectedPriceForSKU: '$'+parseFloat(this.state.historicalPricesForSKU[row.index].price.replace('$','')).toFixed(2).toString(),
                            openPriceSelectedPopUp: true,
                          }
                        );
                      },
                    })}
                  />

                  <SubmitButton
                    text="Save"
                    disabled={false}
                    onClick={() => {
                      if (this.state.selectedActiveBidProductStatus === "Bid Lost" && this.state.selectedActiveBidProductWinningBidder === ""){
                        alertService.error("The Winning Bidder's name is required for a lost bid update.")
                      } else {
                        this.saveBidRowUpdates()
                      }
                    }}
                  />

                  <SubmitButton
                    text="Save and Return"
                    disabled={false}
                    onClick={() => {
                      if (this.state.selectedActiveBidProductStatus === "Bid Lost" && this.state.selectedActiveBidProductWinningBidder === ""){
                        alertService.error("The Winning Bidder's name is required for a lost bid update.")
                      } else {
                        this.saveBidRowUpdates()
                        this.closeActiveBid()
                      }
                    }}
                  />

                  <SubmitButton
                    text="Close"
                    disabled={false}
                    onClick={() => {
                      this.closeActiveBidProduct()
                    }}
                  />
                </Box>
              }
            />
            <PopUp
              openStateVariable={this.state.openPriceSelectedPopUp}
              onCloseFunction={()=>{this.setInputValue('openPriceSelectedPopUp',false)}}
              title="Use Selected Price:"
              largeScreen={this.state.largeScreen}
              dialogContent={
                <>
                  <Box p={2}>
                    <SubmitButton
                      text="Apply price to this row only"
                      onClick={() => {
                        this.setInputValue('selectedActiveBidProductPrice', '$'+parseFloat(this.state.selectedPriceForSKU.replace('$','')).toFixed(2).toString())
                        this.setInputValue('openPriceSelectedPopUp', false)
                      }}
                    />
                  </Box>
                  <Box p={2}>
                    <SubmitButton
                      text="Apply to all rows in the bid for the selected Job Type"
                      onClick={() => {
                        this.setInputValue('openPriceSelectedPopUp', false)
                        this.newPriceForAllBidRows()
                      }}
                    />
                  </Box>
                  <Box p={2}>
                    <SubmitButton
                      text="Apply to all members of this SKU family within this bid."
                      onClick={() => {
                          this.setInputValue('openPriceSelectedPopUp', false)
                          this.newPriceForSKUFamily()
                        }
                      }
                    />
                  </Box>
                </>
              }
            />
            <PopUp
              openStateVariable={this.state.existingUnitInContractPopUp}
              onCloseFunction={()=>{this.setInputValue('existingUnitInContractPopUp',false)}}
              largeScreen={this.state.largeScreen}
              dialogContent={
                <Box display="flex" flexDirection="row">
                  <Box display="flex" flexDirection="column">
                    <Box p={2}>
                      <strong>The following row / SKU already exists in the SLA:</strong>
                    </Box>
                    <Box p={2}>
                      <span>SKU - {this.state.existingUnit['SKU']}, Job Type - {this.state.existingUnit['Job Type']}</span>
                    </Box>
                    <Box p={2}>
                      <strong>Do you want to ignore this row and continue with the rest or stop the scan process entirely?</strong>
                    </Box>
                  </Box>
                  <Box display="flex" flexDirection="column">
                    <Box p={2}>
                      <SubmitButton
                        text="STOP"
                        onClick={() => {
                          this.setInputValue('existingUnitInContractPopUp', false)
                          this.setInputValue('bidUploadingInProgress', false)
                          this.setInputValue("bidsOkay",false)
                          this.setInputValue("bidLoadingProgressValue", 0)
                        }}
                      />
                    </Box>
                    <Box p={2}>
                      <SubmitButton
                        text="CONTINUE"
                        onClick={() => {
                          this.setInputValue('existingUnitInContractPopUp', false)
                          this.setInputValue("bidUploadingInProgress", true)
                          let unitsToAdd = this.state.bidsFromSheet
                          let unitIndex
                          for (let j = 0; j < unitsToAdd.length; j++){
                            if ((unitsToAdd[j]['Job Type'] === this.state.existingUnit['Job Type']) && (unitsToAdd[j]['SKU'] === this.state.existingUnit['SKU'])){
                                unitsToAdd.splice(j,1)
                                j--
                                unitIndex = j
                            }
                          }
                          if (unitIndex === -1){
                            unitIndex = 0
                          }
                          this.bidSheetScanWorker({
                            startingIndex: unitIndex,
                            bidsSheet: unitsToAdd,
                            bidsOkay: this.state.bidsOkay,
                            allSubCoVendors: this.state.subCoVendors.map(vendor => vendor.name),
                            allBidStatuses: this.state.allBidStatuses,
                            allLocations: this.state.allLocations,
                            allJobs: this.state.allJobs,
                            newHistoricalBid: this.state.newHistoricalBid,
                            addToExistingContract: this.state.addToExistingContract,
                            contract: this.state.contractsList[this.state.selectedContractIndex],
                            allSKUs: this.state.allSKUs.map((item) => {return item.sku}),
                            bidLoadingProgressValue: (unitIndex/unitsToAdd.length)*100,
                          })
                        }}
                      />
                    </Box>
                  </Box>
                </Box>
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
                      <span>SKU - {this.state.duplicateRow['SKU']}, Job Type - {this.state.duplicateRow['Job Type']}</span>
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
                          this.setInputValue('bidUploadingInProgress', false)
                          this.setInputValue("bidsOkay",false)
                          this.setInputValue("bidLoadingProgressValue", 0)
                        }}
                      />
                    </Box>
                    <Box p={2}>
                      <SubmitButton
                        text="Accept First Row and Ignore All Duplicates"
                        onClick={() => {
                          this.setInputValue('duplicateRowPopUp', false)
                          this.setInputValue("bidUploadingInProgress", true)
                          let unitsToAdd = this.state.bidsFromSheet
                          let unitIndex
                          for (let j = 0; j < unitsToAdd.length; j++){
                            if (JSON.stringify(unitsToAdd[j]) === JSON.stringify(this.state.duplicateRow)){
                                unitIndex = j
                            }
                          }
                          if (unitIndex === -1){
                            unitIndex = 0
                          }
                          this.bidSheetScanWorker({
                            startingIndex: unitIndex,
                            bidsSheet: unitsToAdd,
                            bidsOkay: this.state.bidsOkay,
                            allSubCoVendors: this.state.subCoVendors.map(vendor => vendor.name),
                            allBidStatuses: this.state.allBidStatuses,
                            allLocations: this.state.allLocations,
                            allJobs: this.state.allJobs,
                            newHistoricalBid: this.state.newHistoricalBid,
                            addToExistingContract: this.state.addToExistingContract,
                            contract: this.state.contractsList[this.state.selectedContractIndex],
                            allSKUs: this.state.allSKUs.map((item) => {return item.sku}),
                            bidLoadingProgressValue: (unitIndex/unitsToAdd.length)*100,
                            duplicateRowFirst: this.state.duplicateRow,
                          })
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

export default Bids