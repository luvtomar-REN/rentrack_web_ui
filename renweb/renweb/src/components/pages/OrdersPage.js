import {
  Box,
  Checkbox,
  Container,
  FormControlLabel,
  Grid,
} from "@material-ui/core";
import Can from "../authentication/Can";
import React from "react";
import { Tabs, TabList, TabPanel, Tab } from "react-tabs";
import { DropdownList } from "react-widgets";
import { alertService } from "../common/alert.service";
import PopUp from "../reusableComponents/PopUp";
import SubmitButton from "../reusableComponents/SubmitButton";
import TableControlled from "../reusableComponents/TableControlled";
import TextBox from "../reusableComponents/TextBox";
import UserStore from "../../stores/UserStore";
import Snags from "./SnagPage";
import OrderDisplay from "../reusableComponents/OrderDisplay";
import Table from "../reusableComponents/ReactTable";
import {
  createAndDownloadWorkbook,
  readFileReturnHTML,
  readFileReturnJSON,
  createATTRANWorkbookAndDownload,
  readATTFileReturnJSON,
} from "../common/excel";
import { element } from "prop-types";
import './react-tabs.css';

class Orders extends React.Component {
  constructor(props) {
    super(props);
    this._isMounted = false;
    this.state = {
      showAddAddressPopUp: false,
      orders: [],
      customers: [],
      viewingOrder: false,
      selectedOrder: {},
      POFilter: "",
      ContractFilter: "",
      CustomerFilter: "",
      ordersColumns: [
        { Header: "PO Number", accessor: "purchaseOrder" },
        { Header: "SLA", accessor: "contract.name" },
        { Header: "Customer", accessor: "customer.name" },
        { Header: "Order Date", accessor: "orderDate" },
        { Header: "Expected Date", accessor: "expectedCompletionDate" },
        { Header: "Status", accessor: "status.name" },
      ],
      orderEntryColumns: [
        { Header: "PO", accessor: "PURCHASE ORDER NO" },
        { Header: "SKU", accessor: "PRODUCTN" },
        { Header: "SN", accessor: "SERIAL NUMBER" },
        { Header: "CLEI", accessor: "CLEI" },
        { Header: "JOB TYPE", accessor: "JOB TYPE" },
        { Header: "WAREHOUSE", accessor: "WAREHOUSE" },
        { Header: "PRICE", accessor: "PRICE" },
        { Header: "QUANTITY", accessor: "QUANTITY" },
        { Header: "NOTES", accessor: "NOTES" },
        { Header: "SHIPPING ADDRESS", accessor: "SHIPPING ADDRESS" },
        {
          Header: "isStandAlone",
          accessor: "checkbox",
        },
      ],
      orderEntryATTColumns: [
        { Header: "AT&T Part Number", accessor: "_1"},
        { Header: "Manufacturer Part Number", accessor: "_2"},
        { Header: "Manufacturer", accessor: "_3"},
        { Header: "Part Description", accessor: "_4"},
        { Header: "Asset Tag", accessor: "_5"},
        { Header: "Serial Number", accessor: "_6"},
        { Header: "Fault Description", accessor: "_7"},
      ],
      ordersToEnter: [],
      ordersToEnterOriginal: [],
      orderToEnterPo: "",
      ordersToEnterSku: "",
      orderToEnterSn: "",
      orderToEnterJobType: "",
      orderToEnterWarehouse: "",
      orderToEnterQty: "",
      orderToEnterShippingAddress: "",
      orderToEnterAttn: "",
      orderToEnterPr: "",
      orderToEnterSalesRep: "",
      orderToEnterCUNotes: "",
      orderToEnterCurrencyType: "",
      ordersToEnterCount: 0,
      orderEntryBillingAddresses:[],
      orderEntryShippingAddresses:[],
      orderEntrySelectedCustomer: "",
      orderEntrySelectedCustomerLocation: "",
      orderEntrySelectedBillingAddress: "",
      selectedPricingContract: "",
      selectedOrderToEnter: {
        "PURCHASE ORDER NO": "New PO",
        "PRODUCTN": "",
        "CLEI": "",
        "JOB TYPE": "",
        "QUANTITY": "",
        "SERIAL NUMBER": "",
        "WAREHOUSE": "",
        "NOTES": "",
        "isStandAlone": false,
        "Attn":"",
      },
      enterOrderDisplay: false,
      user: {},
      RDash: "",
      allWarehouses: [],
      MTIMECount: -1,
      evaluatedCellCount: 0,
      VZWNprefix: "",

      //For AT&T RAN related methods
      isATTUpload: false,
      requesterName: "",
      requesterCSSLName: "",
      requesterEmail: "",
      requesterPhone: "",
      returnSAAttn: "",
      returnSAStreetAddress: "",
      returnSACityStateZIP: "",

      attPO: "",
      attPOLine: "",
      attEmailInvoiceTo: "",

      emailRMARequestTo: [],
      shipForRepairTo: "",
      attnLocation: "",
      ATTRMANumber: "",
      ATTFullSheet: [],
      ATTRowsBeforeOrders: [],
    };

    this.clickStandAloneOption = this.clickStandAloneOption.bind(this);
  }

  async componentDidMount() {
    await this.getCustomerOrders(0, 10, ["","",""]);
    await this.getUser();
    await this.getAllWarehouses();
    await this.getJobs();
    await this.getContractsWithoutPrices("");
    await this.getCustomerNames();
    await this.getCustomerOrderStatuses();
    await this.getCurrencies();
    await this.getProducts(0, 50, ["", ""]);
    await this.getBillingAddressesForCustomer();
    await this.getShippingAddressesForCustomer();
    await this.getAddresses();
  }

  clickStandAloneOption(index){
    let allOrders = this.state.ordersToEnter
    allOrders[index]["isStandAlone"] = allOrders[index]["isStandAlone"] == true ? false : true

    this.setState({
      ordersToEnter: allOrders,
    })
  }

  setInputValue(property, val) {
    this.setState(
      {
        [property]: val,
      },
      () => {}
    );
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
        this.setState({ user: result.user});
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
        this.setState({ jobsList: result.jobs });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async closeViewedOrder() {
    this.setState({ viewingOrder: false }, () => this.getCustomerOrders(this.state.pageIndex, this.state.pageSize, [this.state.POFilter, this.state.ContractFilter, this.state.CustomerFilter]));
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
        this.setState({ CurrencyList: result.currencies });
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
        this.setState({
          customers: result.customers,
        });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getCustomerOrderStatuses() {
    try {
      let res = await fetch("/getCustomerOrderStatuses", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          COstatuses: result.statuses,
        });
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
        this.setState({
          products: result.products.map(pr => pr.sku) || [],
          pageCount: Math.ceil(result.total / pageSize),
        });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setState({ loadingTable: false });
  }
  async getContractsWithoutPrices(searchTerm) {
    try {
      let res = await fetch("/getContractsWithoutPrices", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nameFilter: searchTerm.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          ContractsList: result.contracts || [],
        });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  
  async getCustomerOrders(pageIndex, pageSize, filters){
    this.setState({ loadingOrdersTable: true, pageSize: pageSize, pageIndex: pageIndex, orders: [] });
    try {
      let res = await fetch("/getCustomerOrders", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pageIndex: pageIndex,
          pageSize: pageSize,
          POFilter: filters[0],
          ContractFilter: filters[1].replace("'","''"),
          CustomerFilter: filters[2].replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        this.setState({
          orders: result.orders || [],
          ordersPageCount: Math.ceil(result.total / pageSize),
          loadingOrdersTable: false,
        });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getAddresses() {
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
        this.setState({ addresses: result.addresses });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getAllWarehouses() {
    try {
      let res = await fetch("/getAllWarehouses", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({ allWarehouses: result.warehouses });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async downloadSampleSheet() {
    var sheetData = [
      [
        "PURCHASE ORDER NO",
        "PRODUCTN",
        "SERIAL NUMBER",
        "CLEI",
        "JOB TYPE",
        "WAREHOUSE",
        "PRICE",
        "QUANTITY",
        "NOTES",
        "Shipping Addr.",
        "Attn",
        "",
      ],
    ];

    var sampleList = [
      {
        pO: "SO2035663SIERRA",
        pN: "0101-0002",
        sN: "TA433628SIERRA",
        clei: "",
        jobType: "REPAIR",
        warehouse: "TX-TLBS-DGINV",
        price:"56",
        qty: "",
        notes: "RMA4017433",
        shippingAddress: "",
        attn: "Test Name",
        isStandAlone: "",
      },
      {
        pO: "SO2035663SIERRA",
        pN: "0101-0006",
        sN: "01014526SIERRA",
        clei: "",
        jobType: "REPAIR",
        warehouse: "TX-TLBS-DGINV",
        price:"56",
        qty: "",
        notes: "RMA4017433",
        shippingAddress: "",
        attn: "Test Name2",
        isStandAlone: "",
      },
      {
        pO: "SO2035663SIERRA",
        pN: "0101-0006",
        sN: "31001276SIERRA",
        clei: "",
        jobType: "REPAIR",
        warehouse: "TX-TLBS-DGINV",
        price:"56",
        qty: "",
        notes: "RMA4017433",
        shippingAddress: "",
        attn: "Test Name3",
        isStandAlone: "",
      },
      {
        pO: "SO2035663SIERRA",
        pN: "0101-0006",
        sN: "05417412SIERRA",
        clei: "",
        jobType: "REPAIR",
        warehouse: "TX-TLBS-DGINV",
        price:"56",
        qty: "",
        notes: "RMA4017433",
        shippingAddress: "",
        attn: "Test Name4",
        isStandAlone: "",
      },
    ];
    sampleList.forEach((prod) => {
      sheetData.push([
        prod.pO,
        prod.pN,
        prod.sN,
        prod.clei,
        prod.jobType,
        prod.warehouse,
        prod.price,
        prod.qty,
        prod.notes,
        prod.shippingAddress,
        prod.attn,
        prod.isStandAlone,
      ]);
    });

    var today = new Date();
    var jsonData = {
      workbook:
        "Sample Orders Upload Spreadsheet " +
        today.getDate() +
        "-" +
        (today.getMonth() + 1) +
        "-" +
        today.getFullYear() +
        ".xlsx",
      sheets: [{ name: "Orders", data: sheetData }],
    };
    createAndDownloadWorkbook(jsonData);
  }

  async HandleUploadOrdersSheet(){
    let ordersFromSheet = await readFileReturnJSON(
      this.state.OrdersSheetToUpload,
      "Orders"||"Sheet1"
    )

    let ordersUpdated = []
    ordersFromSheet.forEach(order => {
      ordersUpdated.push({
        "CLEI": order["CLEI"], 
        "NOTES": order["NOTES"], 
        "PRICE": order["PRICE"], 
        "PRODUCTN": order["PRODUCTN"]||order["PRODUCTNO"],
        "JOB TYPE": order["JOB TYPE"],
        "PURCHASE ORDER NO": order["PURCHASE ORDER NO"],
        "QUANTITY": order["QUANTITY"],
        "SERIAL NUMBER": order["SERIAL NUMBER"]||order["SERIALNUM"],
        "SHIPPING ADDRESS": order["Shipping Addr."],
        "Attn": order["Attn"]?order["Attn"]:"",
        "WAREHOUSE": order["WAREHOUSE"],
        "isStandAlone": false,
        "CLEI_color": "black", 
        "NOTES_color": "black", 
        "PRICE_color": "black", 
        "PRODUCTN_color": "black",
        "PURCHASE ORDER NO_color": "black",
        "QUANTITY_color": "black",
        "SERIAL NUMBER_color": "black",
        "Shipping Addr._color": "black",
        "WAREHOUSE_color": "black",
        "CLEI_text": "", 
        "NOTES_text": "", 
        "PRICE_text": "", 
        "PRODUCTN_text": "",
        "PURCHASE ORDER NO_text": "",
        "QUANTITY_text": "",
        "SERIAL NUMBER_text": "",
        "Shipping Addr._text": "",
        "WAREHOUSE_text": "",
      })
    });

    this.setState({
      ordersToEnter: ordersUpdated,
      evaluatedCellCount: 0,
    })
    let ordersUpdated2 = ordersUpdated

    ordersUpdated.forEach(async (order) => {
      for (var field in order)
      {
        if (field.includes("_") || field.includes("isStandAlone")){
          continue
        }
        let evaluation = await this.evaluateCellColor(field, order[field], ordersUpdated.indexOf(order), ordersUpdated)
        ordersUpdated2[ordersUpdated.indexOf(order)][field.toString() + "_color"] = evaluation.color
        ordersUpdated2[ordersUpdated.indexOf(order)][field.toString() + "_text"] = evaluation.text
      }
    });
    
    this.setState({
      ordersToEnter: ordersUpdated2,
      ordersToEnterOriginal: ordersUpdated2,
    })
  }

  async HandleUploadATTOrdersSheet(){
    let sheetRows = await readATTFileReturnJSON(
      this.state.OrdersSheetToUpload,
      "Sheet1"
    )

    let ordersFromSheet = sheetRows.slice(19)

    let rowsBeforeOrders = sheetRows.filter(row => !ordersFromSheet.includes(row)).slice(1,17)

    let ordersToEnter = []
    ordersFromSheet.forEach(order => {
      if (order["_1"] && order["_1"] !== " "){
        ordersToEnter.push(order)
      }
    });

    this.setState({
      requesterName: sheetRows[4]["_2"],
      requesterCSSLName: sheetRows[5]["_2"],
      requesterEmail: sheetRows[6]["_2"],
      requesterPhone: sheetRows[7]["_2"],
      returnSAAttn: sheetRows[10]["_2"],
      returnSAStreetAddress: sheetRows[11]["_2"],
      returnSACityStateZIP: sheetRows[12]["_2"],
      emailRMARequestTo: sheetRows[2]["_5"],
      shipForRepairTo: sheetRows[4]["_5"],
      attPO: sheetRows[14]["_2"],
      attPOLine: sheetRows[15]["_2"].toString(),
      attEmailInvoiceTo: sheetRows[16]["_2"],
      attnLocation: sheetRows[8]["_5"],
      orderEntrySelectedCustomerLocation: sheetRows[8]["_5"],
      selectedPricingContract: "AT&T RAN",
      orderEntrySelectedCustomer: "AT&T RAN",
      ordersToEnter: ordersToEnter,
      ATTFullSheet: sheetRows,
      ATTRowsBeforeOrders: rowsBeforeOrders, 
    }, () => {
      this.getBillingAddressFromCSSL(sheetRows[5]["_2"])
    })
  }

  async getBillingAddressesForCustomer(){
    try {
      let res = await fetch("/getBillingAddressesForCustomer", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: this.state.orderEntrySelectedCustomer.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          orderEntryBillingAddresses: result.billingAddresses,
        });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getShippingAddressesForCustomer(){
    try {
      let res = await fetch("/getShippingAddressesForCustomer", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: this.state.orderEntrySelectedCustomer.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          orderEntryShippingAddresses: result.shippingAddresses,
        });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getCustomerForContract(){
    try {
      let res = await fetch("/getCustomerForContract", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contractName: this.state.selectedPricingContract.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          orderEntrySelectedCustomer: result.customer,
        }, () => {
          if (
              this.state.orderEntrySelectedCustomer === "Numerex" ||
              this.state.orderEntrySelectedCustomer === "Tellabs Broadband LLC" ||
              this.state.orderEntrySelectedCustomer === "Tellabs Enterprise, Inc." ||
              this.state.orderEntrySelectedCustomer === "Sierra Wireless America-ESBU-GenX" ||
              this.state.orderEntrySelectedCustomer === "Sierra Wireless - DO NOT USE"
            ){
            this.setState({
              orderEntrySelectedCustomerLocation: "Dallas"
            }, () => {console.log(this.state.orderEntrySelectedCustomerLocation)})
          } else {
            this.setState({
              orderEntrySelectedCustomerLocation: "Ottawa"
            }, () => {console.log(this.state.orderEntrySelectedCustomerLocation)})
          }
          this.getBillingAddressesForCustomer()
          this.getShippingAddressesForCustomer()
        });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async sendOrderCreationEmail(){
    try{
      let res = await fetch("/sendOrderCreationEmail", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          uploadedOrders: this.state.ordersToEnterOriginal,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          ordersToEnterOriginal: [],
        })
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async createCO_WO_OT(item){
    try {
      let res = await fetch("/createCO_WO_OT", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pO: item["PURCHASE ORDER NO"],
          sku: item["PRODUCTN"],
          sN: item["SERIAL NUMBER"],
          jobType: item["JOB TYPE"],
          warehouse: item["WAREHOUSE"],
          qty: item["QUANTITY"]?item["QUANTITY"].toString():"1",
          shippingAddress: item["SHIPPING ADDRESS"].replace("'","''"),
          attn: item["Attn"]?item["Attn"].replace("'","''"):"",
          cuN: this.state.orderEntrySelectedCustomer.replace("'","''"),
          billingAddress: this.state.orderEntrySelectedBillingAddress.replace("'","''"),
          pr: item["PRICE"]?('$'+parseFloat(item["PRICE"].toString().replace('$','')).toFixed(2).toString()):"$0.00",
          salesRep: this.state.user.first_name + ' ' + this.state.user.last_name,
          cuNotes: item["NOTES"]?item["NOTES"].replace("'","''"):"",
          location: this.state.orderEntrySelectedCustomerLocation,
          currencyType: this.state.orderEntrySelectedCustomerLocation==="Ottawa"?"CAD":"USD",
          contractName: this.state.selectedPricingContract.replace("'","''"),
          MTIMECount: this.state.MTIMECount,
          VZWNprefix: this.state.VZWNprefix,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success("Succesfully uploaded PO# " + item["PURCHASE ORDER NO"] + " - SN# " + item["SERIAL NUMBER"]);
        if (this.state.isATTUpload === true) {
          this.createATTPreAlert({
            "PO": item["PURCHASE ORDER NO"],
            "SN": item["SERIAL NUMBER"],
            "ATTPartNumber": item["ATTPartNumber"],
            "ManPartNumber": item["ManPartNumber"],
            "manufacturer": item["manufacturer"],
            "partDescription": item["partDescription"],
            "assetTag": item["assetTag"],
            "faultDescription": item["faultDescription"],
            "csslName": item["WAREHOUSE"],
          })
        }

        if (this.state.ordersToEnter.length > 0){
          let itms = this.state.ordersToEnter
          let itm = itms[itms.length -1]
          itms = itms.slice(0,itms.length-1)

          //For Ciena orders only
          if (this.state.orderEntrySelectedCustomer.toUpperCase().includes("CIENA")) {
            this.getMTIMECienaCount(itm)
          }

          //For Verizon Nokia orders only
          if (this.state.orderEntrySelectedCustomer.toUpperCase().includes("VERIZON NOKIA")) {
            if (itm["SHIPPING ADDRESS"].toString().toUpperCase().includes("ALBURTIS")){
              this.setInputValue("VZWNprefix", "VZWN-ALB-")
            } else if (itm["SHIPPING ADDRESS"].toString().toUpperCase().includes("STOCKYARD")) {
              this.setInputValue("VZWNprefix", "VZWN-SKY-")
            } else if (itm["SHIPPING ADDRESS"].toString().toUpperCase().includes("RIALTO")) {
              this.setInputValue("VZWNprefix", "VZWN-RIA-")
            }
          }

          //Check if there are red cells for this row
          let redCellsExist = this.checkForRedCells(itm)
          while (redCellsExist === true){
            alertService.error("The following row had red errors and was not uploaded - PURCHASE ORDER NO: " + itm["PURCHASE ORDER NO"] + ", SERIAL NUMBER: " + itm["SERIAL NUMBER"] + ", PRODUCTN: " + itm["PRODUCTN"] + 
            ", NOTES: " + itm["NOTES"] + ", PRICE: " + itm["PRICE"] + ", Shipping Addr.: " + itm["SHIPPING ADDRESS"] + ", WAREHOUSE: " + itm["WAREHOUSE"])
            this.setState({
              ordersToEnter: itms,
            })
            itm = itms[itms.length -1]
            itms = itms.slice(0,itms.length-1)
            //Check if there are red cells for this row
            redCellsExist = this.checkForRedCells(itm)
          }

          let currentOrderCount = this.state.ordersToEnterCount
          this.setState({
            ordersToEnter: itms,
            ordersToEnterCount: currentOrderCount + 1,
          }, () => {
            if (this.state.ordersToEnter.length + this.state.ordersToEnterCount > 50)
            {
              alertService.clear()
            }
            if (itm){
              this.searchExistingPricing(itm)
            }
          })
        }
        else
        {
          alertService.clear()
          alertService.success(this.state.ordersToEnterCount.toString() + " orders were successfully created.")

          if (this.state.isATTUpload === true) {
            let fullSheet = this.state.ATTFullSheet
            fullSheet[0][""] = this.state.ATTRMANumber
            this.setState({
              ATTFullSheet: fullSheet,
            }, () => {
              this.updateAndEmailATTSpreadsheet()
            })
          } else {
            setTimeout(() => {
              this.sendOrderCreationEmail();
            }, 300000)
          }
          
          this.setState({
            ordersToEnter: [],
            selectedPricingContract: "",
            orderEntrySelectedCustomer: "",
            orderEntrySelectedCustomerLocation: "",
            orderEntrySelectedBillingAddress: ""
          })
        }
        
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  checkForRedCells(itm){
    let redCellExists = false
    if (itm["CLEI_color"] === "red"){
      redCellExists = true
    }
    if (itm["NOTES_color"] === "red"){
      redCellExists = true
    }
    if (itm["PRICE_color"] === "red"){
      redCellExists = true
    }
    if (itm["PRODUCTN_color"] === "red"){
      redCellExists = true
    }
    if (itm["PURCHASE ORDER NO_color"] === "red"){
      redCellExists = true
    }
    if (itm["QUANTITY_color"] === "red"){
      redCellExists = true
    }
    if (itm["SERIAL NUMBER_color"] === "red"){
      redCellExists = true
    }
    if (itm["Shipping Addr._color"] === "red"){
      redCellExists = true
    }
    if (itm["WAREHOUSE_color"] === "red"){
      redCellExists = true
    }

    return redCellExists
  }

  async createCO_OT(item){
    try {
      let res = await fetch("/createCO_OT", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pO: item["PURCHASE ORDER NO"],
          sku: item["PRODUCTN"],
          sN: item["SERIAL NUMBER"],
          jobType: item["JOB TYPE"],
          warehouse: item["WAREHOUSE"],
          qty: item["QUANTITY"]?item["QUANTITY"].toString():"1",
          shippingAddress: item["SHIPPING ADDRESS"].replace("'","''"),
          attn: item["Attn"]?item["Attn"].replace("'","''"):"",
          cuN: this.state.orderEntrySelectedCustomer.replace("'","''"),
          billingAddress: this.state.orderEntrySelectedBillingAddress.replace("'","''"),
          pr: '$'+parseFloat(item["PRICE"].toString().replace('$','')).toFixed(2).toString(),
          salesRep: this.state.user.first_name + ' ' + this.state.user.last_name,
          cuNotes: item["NOTES"]?item["NOTES"].replace("'","''"):"",
          location: this.state.orderEntrySelectedCustomerLocation,
          currencyType: this.state.orderEntrySelectedCustomerLocation==="Ottawa"?"CAD":"USD",
          contractName: this.state.selectedPricingContract.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success("Succesfully uploaded PO# " + item["PURCHASE ORDER NO"] + " - SN# " + item["SERIAL NUMBER"]);
        if (this.state.ordersToEnter.length > 0){
          let itms = this.state.ordersToEnter
          let itm = itms[itms.length -1]
          itms = itms.slice(0,itms.length-1)

          //For Verizon Nokia orders only
          if (this.state.orderEntrySelectedCustomer.toUpperCase().includes("VERIZON NOKIA")) {
            console.log(itm["SHIPPING ADDRESS"].toString().toUpperCase())
            if (itm["SHIPPING ADDRESS"].toString().toUpperCase().includes("ALBURTIS")){
              this.setInputValue("VZWNprefix", "VZWN-ALB-")
            } else if (itm["SHIPPING ADDRESS"].toString().toUpperCase().includes("STOCKYARD")) {
              this.setInputValue("VZWNprefix", "VZWN-SKY-")
            } else if (itm["SHIPPING ADDRESS"].toString().toUpperCase().includes("RIALTO")) {
              this.setInputValue("VZWNprefix", "VZWN-RIA-")
            }
          }

          //For Ciena orders only
          if (this.state.orderEntrySelectedCustomer.toUpperCase().includes("CIENA")) {
            this.getMTIMECienaCount(itm)
          }

          //Check if there are red cells for this row
          let redCellsExist = this.checkForRedCells(itm)
          while (redCellsExist === true){
            alertService.error("The following row had red errors and was not uploaded - PURCHASE ORDER NO: " + itm["PURCHASE ORDER NO"] + ", SERIAL NUMBER: " + itm["SERIAL NUMBER"] + ", PRODUCTN: " + itm["PRODUCTN"] + 
            ", NOTES: " + itm["NOTES"] + ", PRICE: " + itm["PRICE"] + ", Shipping Addr.: " + itm["SHIPPING ADDRESS"] + ", WAREHOUSE: " + itm["WAREHOUSE"])
            this.setState({
              ordersToEnter: itms,
            })
            itm = itms[itms.length -1]
            itms = itms.slice(0,itms.length-1)
            //Check if there are red cells for this row
            redCellsExist = this.checkForRedCells(itm)
          }
          
          let currentOrderCount = this.state.ordersToEnterCount
          this.setState({
            ordersToEnter: itms,
            ordersToEnterCount: currentOrderCount + 1,
          }, () => {
            if (this.state.ordersToEnter.length + this.state.ordersToEnterCount > 10)
            {
              alertService.clear()
            }
            if (itm){
              this.searchExistingPricing(itm)
            }
          })
        }
        else
        {
          alertService.clear()
          alertService.success(this.state.ordersToEnterCount.toString() + " orders were successfully created.")
          
          setTimeout(() => {
            this.sendOrderCreationEmail();
          }, 300000)
          
          this.setState({
            ordersToEnter: [],
            selectedPricingContract: "",
            orderEntrySelectedCustomer: "",
            orderEntrySelectedCustomerLocation: "",
            orderEntrySelectedBillingAddress: ""
          })
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  submitOrders(){
    let checkOkay = true

    if (this.state.orderEntrySelectedCustomer === "" && this.state.selectedPricingContract === ""){
      alertService.error("At least one of either customer or SLA must be selected.")
      checkOkay = false
    }

    if (this.state.orderEntrySelectedBillingAddress === ""){
      alertService.error("The billing address must be selected.")
      checkOkay = false
    }

    if (this.state.isATTUpload === true) {
      let items = this.state.ordersToEnter
      let currentOrderCount = this.state.ordersToEnterCount
      this.setState({
        ordersToEnter: items,
        ordersToEnterCount: currentOrderCount + 1,
      }, () => {
        this.createATTRMANumber(items)
      })

    } else {

      if (checkOkay === false){
        return
      } else {
        let items = this.state.ordersToEnter
        let item = items[items.length -1]
        items = items.slice(0,items.length-1)

        //For Verizon Nokia orders only
        if (this.state.orderEntrySelectedCustomer.toUpperCase().includes("VERIZON NOKIA")) {
          if (item["SHIPPING ADDRESS"].toString().toUpperCase().includes("ALBURTIS")){
            this.setInputValue("VZWNprefix", "VZWN-ALB-")
          } else if (item["SHIPPING ADDRESS"].toString().toUpperCase().includes("STOCKYARD")) {
            this.setInputValue("VZWNprefix", "VZWN-SKY-")
          } else if (item["SHIPPING ADDRESS"].toString().toUpperCase().includes("RIALTO")) {
            this.setInputValue("VZWNprefix", "VZWN-RIA-")
          }
        }

        //For Ciena orders only
        if (this.state.orderEntrySelectedCustomer.toUpperCase().includes("CIENA")) {
          this.getMTIMECienaCount(item)
        }
        //Check if there are red cells for this row
        let redCellsExist = this.checkForRedCells(item)
        while (redCellsExist === true){
          alertService.error("The following row had red errors and was not uploaded - PURCHASE ORDER NO: " + item["PURCHASE ORDER NO"] + ", SERIAL NUMBER: " + item["SERIAL NUMBER"] + ", PRODUCTN: " + item["PRODUCTN"] + 
          ", NOTES: " + item["NOTES"] + ", PRICE: " + item["PRICE"] + ", Shipping Addr.: " + item["SHIPPING ADDRESS"] + ", Attn: " + item["Attn"] + ", WAREHOUSE: " + item["WAREHOUSE"])
          this.setState({
            ordersToEnter: items,
          })
          item = items[items.length -1]
          items = items.slice(0,items.length-1)

          if (this.state.orderEntrySelectedCustomer.toUpperCase().includes("CIENA")) {
            this.getMTIMECienaCount(item)
          }
          if (!item){
            break;
          }
          //Check if there are red cells for this row
          redCellsExist = this.checkForRedCells(item)
        }

        let currentOrderCount = this.state.ordersToEnterCount
        this.setState({
          ordersToEnter: items,
          ordersToEnterCount: currentOrderCount + 1,
        }, () => {
          if (item){
            this.searchExistingPricing(item)
          }
        })
      }
      
    }
  }

  async searchExistingPricingForManualOrder () {
    try {
      let res = await fetch("/searchExistingPricing", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: this.state.orderEntrySelectedCustomer.replace("'","''"),
          jobTypeName: this.state.selectedOrderToEnter["JOB TYPE"],
          sku: this.state.selectedOrderToEnter["PRODUCTN"],
          contractName: this.state.selectedPricingContract.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.prices !== null){
          this.setState((prevState) => ({
            selectedOrderToEnter: {
              ...prevState.selectedOrderToEnter,
              "PRICE": result.prices[0].price,
            },
          }))
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async searchExistingPricing(item){
    if (this.state.isATTUpload === true){
      item = {
        "PURCHASE ORDER NO": this.state.attPO,
        "PRODUCTN": item["_2"],
        "SERIAL NUMBER": item["_6"],
        "JOB TYPE": "REPAIR",
        "WAREHOUSE": this.state.requesterCSSLName,
        "QUANTITY": "1",
        "SHIPPING ADDRESS": this.state.returnSAStreetAddress + "@" + this.state.returnSACityStateZIP.split(" ")[2],
        "Attn": this.state.returnSAAttn,
        "ATTPartNumber": item["_1"],
        "ManPartNumber": item["_2"],
        "manufacturer": item["_3"],
        "partDescription": item["_4"],
        "assetTag": item["_5"],
        "faultDescription": item["_7"],
      }
      
      this.createCO_WO_OT(item)
    } else {
      try {
        let res = await fetch("/searchExistingPricing", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerName: this.state.orderEntrySelectedCustomer.replace("'","''"),
            jobTypeName: item["JOB TYPE"],
            sku: item["PRODUCTN"],
            contractName: this.state.selectedPricingContract.replace("'","''"),
          }),
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          if (result.prices.map(price => price.status).includes('SLA active') === true){
            item["PRICE"] = result.prices[0].price
            if (item["JOB TYPE"] === "WARRANTY"){
              this.checkWarranty(item)
            } else {
              if (item.isStandAlone === false) {
                this.createCO_WO_OT(item)
              } else {
                this.createCO_OT(item)
              }
            }
          } else if (result.prices.map(price => price.status).includes('Warranty Validation Only') === true) {
            this.addOrderToSnag(item, "Missing Price",
            "Missing price in SLA and created snag entry for the following: Serial Number - " + item["SERIAL NUMBER"] + ", PO# - " + item["PURCHASE ORDER NO"] + ", SKU - " + item["PRODUCTN"], 
            "There is only a Warranty Validation price of " + result.prices[0].price.toString())
            alertService.warn("Missing price in SLA and created snag entry for the following: Serial Number - " + item["SERIAL NUMBER"] + ", PO# - " + item["PURCHASE ORDER NO"] + ", SKU - " + item["PRODUCTN"])
          } else {
            this.addOrderToSnag(item, "Missing Price",
            "Missing price in SLA and created snag entry for the following: Serial Number - " + item["SERIAL NUMBER"] + ", PO# - " + item["PURCHASE ORDER NO"] + ", SKU - " + item["PRODUCTN"], "")
            alertService.warn("Missing price in SLA and created snag entry for the following: Serial Number - " + item["SERIAL NUMBER"] + ", PO# - " + item["PURCHASE ORDER NO"] + ", SKU - " + item["PRODUCTN"])
          }
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
  }

  async checkWarranty(item){
    try {
      let res = await fetch("/checkWarranty", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sN: item["SERIAL NUMBER"],
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        let itm = item
        if (result.warrantyExpiryDate !== null){
          let expiryDate = new Date(result.warrantyExpiryDate)
          let orderDate = new Date()

          if (expiryDate < orderDate) {
            itm["JOB TYPE"] = "REPAIR"
          }
        }
        this.checkMaxNoOfRepairs(itm)
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async checkMaxNoOfRepairs(item){
    try {
      let res = await fetch("/checkMaxNoOfRepairs", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: item["PRODUCTN"],
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.maxNoOfRepairsExceeded === true){
          this.addOrderToSnag(item, "Max # of Repairs", 
          "Maximum # of repairs exceeded for this unit and created snag entry for the following: Serial Number - " + item["SERIAL NUMBER"] + ", PO# - " + item["PURCHASE ORDER NO"] + ", SKU - " + item["PRODUCTN"], "")
          alertService.warn("Maximum # of repairs exceeded for this unit and created snag entry for the following: Serial Number - " + item["SERIAL NUMBER"] + ", PO# - " + item["PURCHASE ORDER NO"] + ", SKU - " + item["PRODUCTN"])
        } else {
          if (item.isStandAlone === false) {
            this.createCO_WO_OT(item)
          } else {
            this.createCO_OT(item)
          }
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async addOrderToSnag(order, reason, description, notes){
    try {
      let res = await fetch("/addOrderToSnag", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contractName: this.state.selectedPricingContract.replace("'","''"),
          customerName: this.state.orderEntrySelectedCustomer.replace("'","''"),
          sku: order["PRODUCTN"],
          jobTypeName: order["JOB TYPE"],
          pO: order["PURCHASE ORDER NO"],
          sN: order["SERIAL NUMBER"],
          userID: this.state.user.employee_id,
          userEmail: this.state.user.email,
          reason: reason,
          description: description,
          notes: notes,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (this.state.ordersToEnter.length > 0){
          let itms = this.state.ordersToEnter
          let itm = itms[itms.length -1]
          itms = itms.slice(0,itms.length-1)

          //For Verizon Nokia orders only
          if (this.state.orderEntrySelectedCustomer.toUpperCase().includes("VERIZON NOKIA")) {
            console.log(itm["SHIPPING ADDRESS"].toString().toUpperCase())
            if (itm["SHIPPING ADDRESS"].toString().toUpperCase().includes("ALBURTIS")){
              this.setInputValue("VZWNprefix", "VZWN-ALB-")
            } else if (itm["SHIPPING ADDRESS"].toString().toUpperCase().includes("STOCKYARD")) {
              this.setInputValue("VZWNprefix", "VZWN-SKY-")
            } else if (itm["SHIPPING ADDRESS"].toString().toUpperCase().includes("RIALTO")) {
              this.setInputValue("VZWNprefix", "VZWN-RIA-")
            }
          }

          //For Ciena orders only
          if (this.state.orderEntrySelectedCustomer.toUpperCase().includes("CIENA")) {
            this.getMTIMECienaCount(itm)
          }

          //Check if there are red cells for this row
          let redCellsExist = this.checkForRedCells(itm)
          while (redCellsExist === true){
            alertService.error("The following row had red errors and was not uploaded - PURCHASE ORDER NO: " + itm["PURCHASE ORDER NO"] + ", SERIAL NUMBER: " + itm["SERIAL NUMBER"] + ", PRODUCTN: " + itm["PRODUCTN"] + 
            ", NOTES: " + itm["NOTES"] + ", PRICE: " + itm["PRICE"] + ", Shipping Addr.: " + itm["SHIPPING ADDRESS"] + ", Shipping Addr. Attn: " + itm["Attn"]?itm["Attn"]:"" + ", WAREHOUSE: " + itm["WAREHOUSE"])
            this.setState({
              ordersToEnter: itms,
              ordersToEnterOriginal: itms,
            })
            itm = itms[itms.length -1]
            itms = itms.slice(0,itms.length-1)
            //Check if there are red cells for this row
            redCellsExist = this.checkForRedCells(itm)
          }

          this.setState({
            ordersToEnter: itms,
          }, () => {
            if (itm){
              this.searchExistingPricing(itm)
            }
          })
        }
        else
        {
          alertService.clear()
          alertService.success(this.state.ordersToEnterCount.toString() + " orders were successfully created.")
          this.setState({
            ordersToEnter: [],
            selectedPricingContract: "",
            orderEntrySelectedCustomer: "",
            orderEntrySelectedCustomerLocation: "",
            orderEntrySelectedBillingAddress: ""
          })
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  //Evaluates a cell, returning a boolean indicating if issues exist
  async evaluateCellColor(property, value, rowIndex, currentOrders){
    let cellColor = "black"
    let cellMessage = ""
    
    if ((property === "PURCHASE ORDER NO" || property === "PRODUCTN" || property === "SERIAL NUMBER" || property === "JOB TYPE" 
    || property === "WAREHOUSE" || property === "PRICE" || property === "SHIPPING ADDRESS") && 
    (value === "" || !value))
    {
      if (currentOrders[rowIndex]["JOB TYPE"] === "WARRANTY" && property === "PRICE")
      {
        cellColor = "black"
        cellMessage = ""
      }
      else
      {
        cellColor = "red"
        cellMessage = "Please fill in a value"
      }
    }
    else if (property === "PRODUCTN"){
      if (await this.CheckProductExists(value) === false)
      {
        cellColor = "red"
        cellMessage = "This item does not exist, add it and try again"
      }
      else if (await this.CheckProductExistsRDash(value) === false)
      {
        cellColor = "red"
        cellMessage = "Problems with the R- Product. No R- found."
        console.log(cellMessage)
      } 
      else if (await this.CheckProductExistsRDash(value) === true)
      {
        if (await this.CheckAssemblyAdvance(value) === false && await this.CheckAssemblyAdvance2(value) === false)
        {
          cellColor = "red"
          cellMessage = "Problems with the R- Product. Assembly not set up correctly."
          console.log(cellMessage)
        }
      }
    }
    else
    {
      cellColor = "black"
      cellMessage = ""
    }
      
    if (property === "PRODUCTN")
    {
      let evaluation = await this.evaluateCellColor("PRICE", currentOrders[rowIndex]["PRICE"], rowIndex, currentOrders)
      let ordersUpdated2 = this.state.ordersToEnter
      ordersUpdated2[rowIndex]["PRICE_color"] = evaluation.color
      ordersUpdated2[rowIndex]["PRICE_text"] = evaluation.text
      this.setState({
        ordersToEnter: ordersUpdated2,
      })
    }
    //Quantity Check
    else if (property === "QUANTITY")
    {
      if (value === null || value === "") 
      {
        cellColor = "yellow"
        cellMessage = "This will default to quantity 1"
      }
      else if (parseInt(value) === NaN)
      {
        cellColor = "red"
        cellMessage = "This is not a valid quantity"
      }
    }
    //PO check
    else if (property === "PURCHASE ORDER NO")
    {
      let currentOrdersToEnter = currentOrders
      currentOrders.forEach(order => {
        if ((!order["PURCHASE ORDER NO"] || order["PURCHASE ORDER NO"] === "") && (!value || value === "") && currentOrders.indexOf(order) !== rowIndex && order["PURCHASE ORDER NO"] === value)
        {
          cellColor = "yellow"
          cellMessage = "Duplicate PO number" + (this.state.orderEntrySelectedCustomerLocation === "Dallas" ? ", these orders will be merged." : ".")

          currentOrdersToEnter[currentOrdersToEnter.indexOf(order)]["PO_color"] = "yellow"
          currentOrdersToEnter[currentOrdersToEnter.indexOf(order)]["PO_text"] = "Duplicate PO number" + (this.state.orderEntrySelectedCustomerLocation === "Dallas" ? ", these orders will be merged." : ".")
        }
      });
      currentOrders = currentOrdersToEnter

      let currentRow = currentOrders[rowIndex]
      if ( value !== null && value !== "" && await this.existsPO(value) === true )
      {
        cellColor = "yellow"
        if (cellMessage.includes("Duplicate")) 
        {
          cellMessage += "\nPO already exists"
        }
        else
        {
          cellMessage += "PO already exists"
        }
      }

      if (currentRow["PURCHASE ORDER NO"] !== null && currentRow["PURCHASE ORDER NO"].toString() !== "" && currentRow["SERIAL NUMBER"] !== null && currentRow["SERIAL NUMBER"].toString() !== "")
      {
        if (await this.existsPOandSNcombo(currentRow["PURCHASE ORDER NO"].toString(), currentRow["SERIAL NUMBER"].toString()) === true)
        {
          cellColor = "red"
          cellMessage = "SerialNumber PO combo already exists"
        }
      }
    }

    else if (property === "JOB TYPE")
    {
      if (value === null || value === "")
      {
        cellColor = "red"
        cellMessage = "Please select a type"
      }
      else if (value !== null)
      {
        let evaluation = await this.evaluateCellColor("PRICE", currentOrders[rowIndex]["PRICE"], rowIndex, currentOrders)
        let ordersUpdated2 = this.state.ordersToEnter
        ordersUpdated2[rowIndex]["PRICE_color"] = evaluation.color
        ordersUpdated2[rowIndex]["PRICE_text"] = evaluation.text
        this.setState({
          ordersToEnter: ordersUpdated2,
        })
      }
    }

    else if (property === "WAREHOUSE")
    {
      if (value !== null && await this.CheckExistsT005(value) === false)
      {
        cellColor = "red"
        cellMessage = "This warehouse does not exist, select a different one and try again"
      }
      else if (value !== null)
      {
        let evaluation = await this.evaluateCellColor("PRICE", currentOrders[rowIndex]["PRICE"], rowIndex, currentOrders)
        let ordersUpdated2 = this.state.ordersToEnter
        ordersUpdated2[rowIndex]["PRICE_color"] = evaluation.color
        ordersUpdated2[rowIndex]["PRICE_text"] = evaluation.text
        this.setState({
          ordersToEnter: ordersUpdated2,
        })
      }
    }

    else if (property === "PRICE" && (value === null || value === "") && 
    (currentOrders[rowIndex]["PRODUCTN"] !== null && currentOrders[rowIndex]["PRODUCTN"].toString() !== "") && 
    (currentOrders[rowIndex]["PURCHASE ORDER NO"] !== null && currentOrders[rowIndex]["PURCHASE ORDER NO"].toString() !== "") && 
    (currentOrders[rowIndex]["JOB TYPE"] !== null && currentOrders[rowIndex]["JOB TYPE"].toString() !== ""))
    {
      let cellValueUpdated = await this.CalculatePrice(currentOrders[rowIndex]["PRODUCTN"].toString(), this.state.orderEntrySelectedCustomer, 
      currentOrders[rowIndex]["CLEI"] === null ? "" : currentOrders[rowIndex]["PRODUCTN"].toString(), 
      currentOrders[rowIndex]["JOB TYPE"].toString())

      if (cellValueUpdated !== "")
      {
        cellColor = "black"
        cellMessage = ""
      }
    }

    else if (property === "SERIAL NUMBER")
    {
      let currentRow = currentOrders[rowIndex]

      if ( (value === null || value.toString().toUpperCase().includes("MISSING")) && 
      (this.state.orderEntrySelectedCustomerLocation !== "Dallas" || 
      ( this.state.orderEntrySelectedCustomerLocation === "Dallas" && this.state.orderEntrySelectedCustomer.toUpperCase().includes("SIERRA") ) ) )
      {
        cellColor = "red"
        cellMessage = "Serial Number missing"
      }
      else if (this.state.orderEntrySelectedCustomerLocation === "Dallas" && this.state.orderEntrySelectedCustomer.toUpperCase().includes("SIERRA"))
      {
        cellColor = "black"
        cellMessage = ""
      }
      else if (currentRow["PURCHASE ORDER NO"] !== null && currentRow["PURCHASE ORDER NO"].toString() !== "" && currentRow["SERIAL NUMBER"] !== null && currentRow["SERIAL NUMBER"].toString() !== "")
      {
        
        if (this.existsSNActive(currentRow["SERIAL NUMBER"].toString()) === true)
        {
          cellColor = "red"
          cellMessage = "Serial Number already exists in an Order Ticket entry"
        }
        else if (this.existsSNinCONotes(currentRow["SERIAL NUMBER"].toString()) === true)
        {
          cellColor = "red"
          cellMessage = "Serial Number already exists in an existing Sales Order's notes"
        }
        else
        {
          cellColor = "black"
          cellMessage = ""
        }

      }

      else if ( currentOrders.map(order => order["SERIAL NUMBER"].toString()).filter(sn => sn===currentRow["SERIAL NUMBER"].toString()).length > 1 )
      {
        cellColor = "red"
        cellMessage = "Serial Number occurs at least twice in the spreadsheet."
        alertService.error("The Serial Number " + currentRow["SERIAL NUMBER"].toString() + " occurs at least twice in the spreadsheet.")
      }

      if ( cellColor === "black" && value !== null && this.existsSN(value) === true )
      {
        cellColor = "yellow"
        cellMessage = "This serialnumber has entered the system before and is likely an RMa"
      }
    }

    this.setState({
      evaluatedCellCount: this.state.evaluatedCellCount + 1,
    }, () => {
      if (this.state.evaluatedCellCount === this.state.ordersToEnter.length*10)
      {
        alertService.success("All cells have been evaluated")
      }
    })
    return {color: cellColor, text: cellMessage}

  }

  async CheckProductExists(sku){

    try {
      let res = await fetch("/CheckProductExists", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: sku,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        return result.products!==null?true:false
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async CheckProductExistsRDash(sku){
    try {
      let res = await fetch("/CheckProductExistsRDash", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: sku,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.products !== null){
          return true
        } else {
          return false
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async CheckAssemblyAdvance(sku){

    try {
      let res = await fetch("/CheckAssemblyAdvance", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: sku,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.assemblies === null){
          return false
        } else {
          return true
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async CheckAssemblyAdvance2(sku){

    try {
      let res = await fetch("/CheckAssemblyAdvance2", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: sku,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.assemblies === null){
          this.setState({
            RDash: 'Assembly not set up correctly (Advance2).'
          }, () => {})
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async existsPO(pO)
  {
    try {
      let res = await fetch("/existsPO", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pO: pO,
          location: this.state.orderEntrySelectedCustomerLocation,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.purchaseOrders !== null){
          return true
        } 
        else 
        {
          return false
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async existsPOandSNcombo(pO, sN)
  {
    try {
      let res = await fetch("/existsPOandSNcombo", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pO: pO,
          sN: sN,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.pOsNcombos !== null){
          return true
        } 
        else 
        {
          return false
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async CheckExistsT005(whName)
  {
    try {
      let res = await fetch("/CheckExistsT005", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          whName: whName,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.warehouses === null){
          return false
        } 
        else 
        {
          return true
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async CalculatePrice(mpn, customerName, clei, type)
  {
    try {
      let res = await fetch("/CalculatePrice", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mpn: mpn,
          customerName: customerName.replace("'","''"),
          clei: clei,
          type: type,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        return result.price
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async existsSN(sN)
  {
    try {
      let res = await fetch("/existsSN", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sN: sN,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.sNs === null)
        {
          return false
        }
        else
        {
          return true
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async existsSNActive(sN)
  {
    try {
      let res = await fetch("/existsSNActive", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sN: sN,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.sNs === null)
        {
          return false
        }
        else
        {
          return true
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async existsSNinCONotes(sN)
  {
    try {
      let res = await fetch("/existsSNinCONotes", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sN: sN,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        if (result.sNs === null)
        {
          return false
        }
        else
        {
          return true
        }
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  saveOrder(){
    if (
      this.state
        .selectedOrderToEnterIndex === -1
    ) {
      this.setState(
        {
          ordersToEnter: this.state.ordersToEnter.concat(
            this.state.selectedOrderToEnter
          ),
        },
        async () => {

          //Update the color code of the cells of the selected row if needed
          let ordersUpdated2 = this.state.ordersToEnter
      
          for (var field in ordersUpdated2[ordersUpdated2.length-1])
          {
            if (field.includes("_") || field.includes("isStandAlone")){
              continue
            }
            let evaluation = await this.evaluateCellColor(field, ordersUpdated2[ordersUpdated2.length-1][field], ordersUpdated2.length-1, this.state.ordersToEnter)
            ordersUpdated2[ordersUpdated2.length-1][field.toString() + "_color"] = evaluation.color
            ordersUpdated2[ordersUpdated2.length-1][field.toString() + "_text"] = evaluation.text
          }
          this.setState({
            ordersToEnter: ordersUpdated2,
          })
          alertService.success(
            "Successfully Added The Order To Preview"
          );
        }
      );
    } else {

      let newOrders = [
        ...this.state.ordersToEnter,
      ];
      newOrders[
        this.state.selectedOrderToEnterIndex
      ] = this.state.selectedOrderToEnter;
      this.setState(
        {
          ordersToEnter: newOrders,
        },
        async () => {

          //Update the color code of the cells of the selected row if needed
          let ordersUpdated2 = this.state.ordersToEnter
      
          for (var field in ordersUpdated2[this.state.selectedOrderToEnterIndex])
          {
            if (field.includes("_") || field.includes("isStandAlone")){
              continue
            }
            let evaluation = await this.evaluateCellColor(field, ordersUpdated2[this.state.selectedOrderToEnterIndex][field], this.state.selectedOrderToEnterIndex, this.state.ordersToEnter)
            ordersUpdated2[this.state.selectedOrderToEnterIndex][field.toString() + "_color"] = evaluation.color
            ordersUpdated2[this.state.selectedOrderToEnterIndex][field.toString() + "_text"] = evaluation.text
          }
          this.setState({
            ordersToEnter: ordersUpdated2,
          }, () => {console.log(this.state.ordersToEnter)})

          alertService.success(
            "Successfully Edited The Order To Preview"
          );
        }
      );
    }
  }

  clearAddOrder(){
    this.setState({
      selectedOrderToEnter: {
        "PURCHASE ORDER NO": "New PO",
        "PRODUCTN": "Use CLEI",
        "CLEI": "Use SKU",
        "JOB TYPE": "",
        "QUANTITY": "",
        "SHIPPING ADDRESS": "",
        "WAREHOUSE": "",
        "isStandAlone": false,
        "Attn": "",
      },
      selectedOrderToEnterIndex: -1,
    })
  }

  async getMTIMECienaCount(item)
  {
    try {
      let res = await fetch("/getMTIMECienaCount", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: item["PRODUCTN"],
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        this.setState({
          MTIMECount: result.total,
        })
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getBillingAddressFromCSSL(csslName)
  {
    try {
      let res = await fetch("/getBillingAddressFromCSSL", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          csslName: csslName,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        this.setState({
          orderEntrySelectedBillingAddress: result.billingAddress,
        })
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async createATTPreAlert(item)
  {
    try {
      let res = await fetch("/createATTPreAlert", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          po: item["PO"],
          ATTPartNumber: item["ATTPartNumber"],
          ManPartNumber: item["ManPartNumber"],
          manufacturer: item["manufacturer"],
          partDescription: item["partDescription"],
          assetTag: item["assetTag"],
          serialNumber: item["SN"],
          faultDescription: item["faultDescription"],
          csslName: item["csslName"],
          ATTRMANumber: this.state.ATTRMANumber,
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success("Successfully created pre alert for the AT&T order with PO" + item["PO"] + " and SN " + item["SN"])
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async createATTRMANumber(items)
  {
    try {
      let res = await fetch("/createATTRMANumber", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success === true) {
        this.setState({
          ATTRMANumber: result.rmaString
        }, () => {
          let item = items[items.length -1]
          items = items.slice(0,items.length-1)
          if (item){
            this.searchExistingPricing(item)
          }
        })
        alertService.success("Successfully created RMA Number for the AT&T order with PO" + this.state.attPO)
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async updateAndEmailATTSpreadsheet()
  {
    try {
      let res = await fetch("/updateAndEmailATTSpreadsheet", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rmaNumber: this.state.ATTFullSheet[0][""],
          date: this.state.ATTFullSheet[2]["_2"]?
          (this.state.ATTFullSheet[2]["_2"]):"",
          requesterName: this.state.requesterName,
          requesterCSSLName: this.state.requesterCSSLName,
          requesterPhone: this.state.requesterPhone,
          requesterEmail: this.state.requesterEmail,
          returnSAAttn: this.state.returnSAAttn,
          returnSACityStateZIP: this.state.returnSACityStateZIP,
          returnSAStreetAddress: this.state.returnSAStreetAddress,
          PO: this.state.attPO,
          POLine: this.state.attPOLine,
          attEmailInvoiceTo: this.state.attEmailInvoiceTo,
          emailRMARequestTo: this.state.emailRMARequestTo,
          emailRMARequestTo2: this.state.ATTFullSheet[3]["_5"],
          shipItemsRepairToName: this.state.ATTFullSheet[4]["_5"],
          shipItemsRepairToStreet: this.state.ATTFullSheet[5]["_5"],
          shipItemsRepairToState: this.state.ATTFullSheet[6]["_5"],
          shipItemsRepairToZip: this.state.ATTFullSheet[7]["_5"],
          shipItemsRepairToCountry: this.state.ATTFullSheet[8]["_5"],
          orders: this.state.ATTFullSheet.slice(18).filter(row => row["_2"]).slice(1),
        }),
      });

      let result = await res.json();
      if (result && result.success === true) {
        alertService.success("Successfully updated the AT&T order with the RMA number - " + this.state.ATTRMANumber)
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  render() {
    return (
      <>
        <div className="app">
          <div className="container top">
            <Tabs>
              <TabList>
                <Tab>Orders</Tab>
                <Tab>Snags</Tab>
              </TabList>
              <TabPanel>
                <Tabs>
                  <TabList>
                    <Tab>Active Orders</Tab>
                    <Tab>Historical Orders</Tab>
                    <Tab>Upload Orders</Tab>
                  </TabList>
                  <TabPanel>
                    <div className="box stretch">
                      <div className="box stretch">
                        Filters: <br />
                        <Box display="flex" flexDirection={window.innerWidth > 960?"row":"column"} flexWrap="wrap" justifyContent="space-around" padding={2}>
                          <Box p={2}>
                            <TextBox
                              type="text"
                              label="PO Number"
                              placeholder="PO Number"
                              value={
                                this.state.POFilter ? this.state.POFilter : ""
                              }
                              onChange={(val) =>
                                this.setState({ POFilter: val.target.value }, () => {
                                  this.getCustomerOrders(this.state.pageIndex, this.state.pageSize, [this.state.POFilter, this.state.ContractFilter, this.state.CustomerFilter])
                                })
                              }
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                          
                          <Box display="flex" flexDirection="column" justifyContent="space-around">
                            <Box p={2}>
                              <div>SLA:</div>
                              <DropdownList
                                filter
                                className="medium"
                                data={
                                  this.state.ContractsList
                                    ? this.state.ContractsList.map(con => con.name)
                                    : []
                                }
                                value={
                                  this.state.ContractFilter
                                    ? this.state.ContractFilter
                                    : ""
                                }
                                onSearch={(searchTerm) =>
                                  this.getContractsWithoutPrices(searchTerm)
                                }
                                onChange={(val) => {
                                  this.setState({ ContractFilter: val }, () => {
                                    this.getCustomerOrders(this.state.pageIndex, this.state.pageSize, [this.state.POFilter, this.state.ContractFilter, this.state.CustomerFilter])
                                  });
                                }}
                              />
                            </Box>
                            <Box p={2}>
                              <SubmitButton
                                text="Reset SLA Filter"
                                onClick={() => {
                                  this.setState({
                                    ContractFilter: ""
                                  }, () => {
                                    this.getCustomerOrders(this.state.pageIndex, this.state.pageSize, [this.state.POFilter, this.state.ContractFilter, this.state.CustomerFilter])
                                  })
                                }}
                              />
                            </Box>
                          </Box>
                          
                          <Box display="flex" flexDirection="column" justifyContent="space-around">
                            <Box p={2}>
                              <div>Customer:</div>
                              <DropdownList
                                filter
                                className="medium"
                                data={
                                  this.state.customers
                                    ? this.state.customers.map(cus => cus.name)
                                    : []
                                }
                                value={
                                  this.state.CustomerFilter
                                    ? this.state.CustomerFilter
                                    : ""
                                }
                                onChange={(val) => {
                                  this.setState({ CustomerFilter: val }, () => {
                                    this.getCustomerOrders(this.state.pageIndex, this.state.pageSize, [this.state.POFilter, this.state.ContractFilter, this.state.CustomerFilter]);
                                  });
                                }}
                              />
                            </Box>
                            <Box p={2}>
                              <SubmitButton
                                text="Reset Customer Filter"
                                onClick={() => {
                                  this.setState({
                                    CustomerFilter: ""
                                  }, () => {
                                    this.getCustomerOrders(this.state.pageIndex, this.state.pageSize, [this.state.POFilter, this.state.ContractFilter, this.state.CustomerFilter])
                                  })
                                }}
                              />
                            </Box>
                          </Box>

                        </Box>
                      </div>
                      <TableControlled
                        columns={this.state.ordersColumns}
                        data={this.state.orders}
                        fetchData={(pageIndex, pageSize, filters) =>
                          this.getCustomerOrders(pageIndex, pageSize, filters)
                        }
                        pageSize={this.state.pageSize}
                        pageCount={this.state.ordersPageCount}
                        filters={[
                          this.state.POFilter,
                          this.state.ContractFilter,
                          this.state.CustomerFilter,
                        ]}
                        loading={this.state.loadingOrdersTable}
                        getRowProps={(row) => {
                          if (row.original.notes.includes("WARRANTY") && row.original.warrantyExpiryDate){
                            let warrantyExpiryDate = row.original.warrantyExpiryDate
                            if (warrantyExpiryDate){
                              let expiryDate = new Date(warrantyExpiryDate)
                              let orderDate = new Date(row.original.orderDate)
                              if (expiryDate < orderDate) {
                                return({
                                  className: "yellow",
                                  title: "Warranty Expired",
                                  onClick: () => {
                                    this.setState({
                                      selectedOrder: this.state.orders[row.index],
                                      viewingOrder: true,
                                    });
                                  },
                                })
                              } else {
                                return({
                                  className: "clickable",
                                  onClick: () => {
                                    this.setState({
                                      selectedOrder: this.state.orders[row.index],
                                      viewingOrder: true,
                                    });
                                  },
                                })
                              }
                            }
                          } else {
                            return({
                              className: "clickable",
                              onClick: () => {
                                this.setState({
                                  selectedOrder: this.state.orders[row.index],
                                  viewingOrder: true,
                                }, () => console.log(this.state.selectedOrder));
                              },
                            })
                          }
                        }}
                      />
                      
                      <PopUp
                        openStateVariable={this.state.viewingOrder}
                        disableDefaultPopupExit={true}
                        onCloseFunction={() => {
                          this.setState({ viewingOrder: false });
                        }}
                        largeScreen={window.innerWidth > 960}
                        dialogContent={
                          <OrderDisplay
                            order={this.state.selectedOrder}
                            close={this.closeViewedOrder.bind(this)}
                          />
                        }
                      />
                    </div>
                  </TabPanel>
                  <TabPanel></TabPanel>
                  <TabPanel>
                    <h1>Upload Orders</h1>

                    <Container maxWidth={false}>
                      <Grid container justify="center" spacing={2}>
                        <Grid item xs={6}>
                          <p className="box stretch">
                            The spreadsheet upload must match the format in the
                            example spreadsheet. Each order must include the PO,
                            SKU or CLEI, JOB TYPE, QUANTITY, ADDRESS, WAREHOUSE,
                            and isStandAlone fields where WAREHOUSE and
                            isStandAlone are fields specific for creating orders
                            in AP. <br /> <br /> The NOTES field can be used to
                            add notes to the order and can be left blank. The
                            CLEI field can be left blank, in which case the SKU
                            field will be used or vice versa. The SLA
                            selected will be used to determine the price for the
                            order.
                          </p>
                        </Grid>
                        <Grid item xs={6}>
                          <div className="box stretch">
                            Add Orders VIA Spreadsheet
                            <div>
                              <SubmitButton
                                text="Download Sample Spreadsheet"
                                onClick={() => this.downloadSampleSheet()}
                              />
                            </div>
                            <div className="mb-3">
                              <label htmlFor="formFile" className="form-label">
                                Upload Order Sheet
                              </label>
                              <input
                                className="form-control"
                                type="file"
                                id="formFile"
                                onChange={(event) =>
                                  this.setState(
                                    {
                                      OrdersSheetToUpload:
                                        event.target.files[0],
                                      isATTUpload: false
                                    },
                                    () => this.HandleUploadOrdersSheet()
                                  )
                                }
                              />
                            </div>
                          </div>
                          <div className="box stretch">
                            Add AT&T RAN Orders VIA Spreadsheet
                            <div>
                              <SubmitButton
                                text="Download Sample AT&T RAN Spreadsheet"
                                onClick={() => createATTRANWorkbookAndDownload()}
                              />
                            </div>
                            <div className="mb-3">
                              <label htmlFor="formFile" className="form-label">
                                Upload AT&T RAN Order Sheet
                              </label>
                              <input
                                className="form-control"
                                type="file"
                                id="formFile"
                                onChange={(event) =>
                                  this.setState(
                                    {
                                      OrdersSheetToUpload:
                                        event.target.files[0],
                                      isATTUpload: true,
                                    },
                                    () => this.HandleUploadATTOrdersSheet()
                                  )
                                }
                              />
                            </div>
                          </div>
                        </Grid>
                        <Grid item xs={12}>
                          <Grid container spacing={2}>
                            <Grid item xs={4}>
                              <SubmitButton
                                text="Add an Order To Preview"
                                onClick={() =>
                                  this.setState({
                                    selectedOrderToEnter: {
                                      "PURCHASE ORDER NO": "New PO",
                                      "PRODUCTN": "Use CLEI",
                                      "CLEI": "Use SKU",
                                      "JOB TYPE": "",
                                      "QUANTITY": "",
                                      "SHIPPING ADDRESS": "",
                                      "WAREHOUSE": "",
                                      "isStandAlone": false,
                                      "Attn": "",
                                    },
                                    enterOrderDisplay: true,
                                    selectedOrderToEnterIndex: -1,
                                  })
                                }
                              />
                            </Grid>
                            <Grid item xs={4}>
                              <SubmitButton
                                text="Clear Orders From Preview"
                                onClick={() =>
                                  this.setState({ ordersToEnter: [], ordersToEnterOriginal: [] })
                                }
                              />{" "}
                            </Grid>{" "}
                            <Grid item xs={4}>
                              <SubmitButton
                                text="Submit Orders In Preview"
                                onClick={() => {
                                  this.submitOrders()
                                }
                                }
                              />{" "}
                            </Grid>{" "}
                          </Grid>
                        </Grid>
                        <div className="box stretch">
                          <Box display="flex" flexDirection="row" justifyContent="space-around" width="100%">
                            
                            <div className="box">
                              SLA:
                              <DropdownList
                                filter
                                data={this.state.ContractsList?this.state.ContractsList:[]}
                                textField="name"
                                value={
                                  this.state.selectedPricingContract
                                }
                                onChange={(val) =>
                                  this.setState({
                                    selectedPricingContract: val.name,
                                  }, () => {
                                    this.getCustomerForContract()
                                  })
                                }
                                onSearch={(searchTerm) =>
                                  this.getContractsWithoutPrices(searchTerm)
                                }
                                defaultValue=""
                              />

                              <SubmitButton
                                text="Reset SLA"
                                onClick={() => {
                                  this.setInputValue("selectedPricingContract", "")
                                }}
                              />
                            </div>
                            
                            <div className="box">
                              Customer:
                              <DropdownList
                                filter
                                data={this.state.customers?this.state.customers.map(customer => customer.name):[]}
                                textField="name"
                                value={
                                  this.state.orderEntrySelectedCustomer || {
                                    name: "",
                                  }
                                }
                                onChange={(val) =>
                                  this.setState({ 
                                    orderEntrySelectedCustomer: val 
                                  }, () => {
                                    if (
                                        val === "Numerex" ||
                                        val === "Tellabs Broadband LLC" ||
                                        val === "Tellabs Enterprise, Inc." ||
                                        val === "Sierra Wireless America-ESBU-GenX" ||
                                        val === "Sierra Wireless - DO NOT USE"
                                      ){
                                      this.setState({
                                        orderEntrySelectedCustomerLocation: "Dallas"
                                      }, () => {console.log(this.state.orderEntrySelectedCustomerLocation)})
                                    } else {
                                      this.setState({
                                        orderEntrySelectedCustomerLocation: "Ottawa"
                                      }, () => {console.log(this.state.orderEntrySelectedCustomerLocation)})
                                    }
                                    this.getBillingAddressesForCustomer()
                                    this.getShippingAddressesForCustomer()
                                  })
                                }
                                defaultValue=""
                              />

                              <SubmitButton
                                text="Reset Customer"
                                onClick={() => {
                                  this.setInputValue("orderEntrySelectedCustomer", "")
                                }}
                              />
                            </div>
                            
                            <div className="box">
                              Billing Address:
                              <DropdownList
                                filter
                                data={this.state.orderEntryBillingAddresses?this.state.orderEntryBillingAddresses.map(address => address.name):[]}
                                textField="name"
                                value={
                                  this.state.orderEntrySelectedBillingAddress || {
                                    name: "",
                                  }
                                }
                                onChange={(val) =>
                                  this.setState({ orderEntrySelectedBillingAddress: val })
                                }
                                defaultValue=""
                              />

                              <SubmitButton
                                text="Reset Billing Address"
                                onClick={() => {
                                  this.setInputValue("orderEntrySelectedBillingAddress", "")
                                }}
                              />
                            </div>
                            
                          </Box>
                          {this.state.isATTUpload===true?
                          <Table
                            columns={this.state.orderEntryATTColumns}
                            data={this.state.ordersToEnter || []}
                            loading={this.state.loadingOrdersTable}
                            getRowProps={(row) => ({
                              className: "clickable",
                              onClick: () => {
                              },
                            })}
                          />:
                          
                          <Table
                            columns={this.state.orderEntryColumns}
                            data={this.state.ordersToEnter || []}
                            loading={this.state.loadingOrdersTable}
                            getRowProps={(row) => ({
                              className: "clickable",
                              onClick: () => {
                                this.setState({
                                  selectedOrderToEnter: this.state
                                    .ordersToEnter[row.index],
                                  enterOrderDisplay: true,
                                  selectedOrderToEnterIndex: row.index,
                                });
                              },
                            })}
                            checkBoxFunction={this.clickStandAloneOption}
                          />}
                          <div className="Box instructions center">
                            When finished entering orders please click the
                            submit orders in preview button.
                          </div>
                          <PopUp
                            openStateVariable={
                              this.state.enterOrderDisplay || false
                            }
                            disableDefaultPopupExit={true}
                            onCloseFunction={() => {
                              this.setState({ enterOrderDisplay: false });
                            }}
                            largeScreen={window.innerWidth > 960}
                            dialogContent={
                              <Container>
                                <Grid container justify="center" spacing={2}>
                                  <Grid item xs={6}>
                                    {this.state.selectedOrderToEnterIndex ===
                                    -1 ? (
                                      <h1>Adding Order</h1>
                                    ) : (
                                      <h1>Editing Order</h1>
                                    )}
                                  </Grid>
                                  <Grid item xs={6}>
                                    <TextBox
                                      type="text"
                                      label="PO Number"
                                      value={
                                        this.state.selectedOrderToEnter["PURCHASE ORDER NO"]
                                          ? this.state.selectedOrderToEnter["PURCHASE ORDER NO"]
                                          : ""
                                      }
                                      onChange={(val) => {
                                        let newVal = val.target.value;
                                        this.setState((prevState) => ({
                                          selectedOrderToEnter: {
                                            ...prevState.selectedOrderToEnter,
                                            "PURCHASE ORDER NO": newVal,
                                          },
                                        }));
                                      }}
                                      onKeyDown={(e) => {}}
                                    />{" "}
                                  </Grid>
                                  <Grid item xs={6}>
                                    <TextBox
                                      type="text"
                                      label="Serial Number"
                                      value={
                                        this.state.selectedOrderToEnter["SERIAL NUMBER"]
                                          ? this.state.selectedOrderToEnter["SERIAL NUMBER"]
                                          : ""
                                      }
                                      onChange={(val) => {
                                        let newVal = val.target.value;
                                        this.setState((prevState) => ({
                                          selectedOrderToEnter: {
                                            ...prevState.selectedOrderToEnter,
                                            "SERIAL NUMBER": newVal,
                                          },
                                        }));
                                      }}
                                      onKeyDown={(e) => {}}
                                    />{" "}
                                  </Grid>
                                  <Grid item xs={6}>
                                    Shipping Address:
                                    <DropdownList
                                      filter
                                      allowCreate="onFilter"
                                      onCreate={() =>
                                        this.setState({
                                          showAddAddressPopUp: true,
                                        })
                                      }
                                      data={this.state.orderEntryShippingAddresses?this.state.orderEntryShippingAddresses.map(addr => addr.name):[]}
                                      textField="name"
                                      value={
                                        this.state.selectedOrderToEnter["SHIPPING ADDRESS"]
                                      }
                                      onChange={(val) =>
                                        this.setState((prevState) => ({
                                          selectedOrderToEnter: {
                                            ...prevState.selectedOrderToEnter,
                                            "SHIPPING ADDRESS": val,
                                          },
                                        }))
                                      }
                                    />
                                    <TextBox
                                      type="text"
                                      label="Attn"
                                      value={
                                        this.state.selectedOrderToEnter["Attn"]
                                          ? this.state.selectedOrderToEnter["Attn"]
                                          : ""
                                      }
                                      onChange={(val) => {
                                        let newVal = val.target.value;
                                        this.setState((prevState) => ({
                                          selectedOrderToEnter: {
                                            ...prevState.selectedOrderToEnter,
                                            "Attn": newVal,
                                          },
                                        }));
                                      }}
                                      onKeyDown={(e) => {}}
                                    />{" "}
                                  </Grid>
                                  <Grid item xs={6}>
                                    SKU:
                                    <DropdownList
                                      filter
                                      data={[
                                        "Use CLEI",
                                      ].concat(this.state.products)}
                                      textField="sku"
                                      value={
                                        this.state.selectedOrderToEnter["PRODUCTN"]==="Use CLEI"?"":this.state.selectedOrderToEnter["PRODUCTN"]
                                      }
                                      minLength={3}
                                      onSearch={(searchTerm) =>
                                        this.getProducts(0, 50, [
                                          searchTerm,
                                          "",
                                        ])
                                      }
                                      onChange={(val) =>
                                        this.setState((prevState) => ({
                                          selectedOrderToEnter: {
                                            ...prevState.selectedOrderToEnter,
                                            "PRODUCTN": val==="Use CLEI"?"":val,
                                          },
                                        }), () => {
                                          this.searchExistingPricingForManualOrder()
                                        })
                                      }
                                    />
                                  </Grid>
                                  <Grid item xs={6}>
                                    CLEI:
                                    <DropdownList
                                      filter
                                      data={["Use SKU"].concat(
                                        this.state.products
                                      )}
                                      textField="sku"
                                      value={
                                        this.state.selectedOrderToEnter["CLEI"]==="Use SKU"?"":this.state.selectedOrderToEnter["CLEI"]
                                      }
                                      minLength={3}
                                      onSearch={(searchTerm) =>
                                        this.getProducts(0, 50, [
                                          searchTerm,
                                          "",
                                        ])
                                      }
                                      onChange={(val) =>
                                        this.setState((prevState) => ({
                                          selectedOrderToEnter: {
                                            ...prevState.selectedOrderToEnter,
                                            "CLEI": val==="Use SKU"?"":val,
                                          },
                                        }))
                                      }
                                    />
                                  </Grid>
                                  <Grid item xs={6}>
                                    Job Type:
                                    <DropdownList
                                      filter
                                      data={this.state.jobsList}
                                      textField="name"
                                      value={
                                        this.state.selectedOrderToEnter["JOB TYPE"]
                                      }
                                      onChange={(val) =>{
                                        this.setState((prevState) => ({
                                          selectedOrderToEnter: {
                                            ...prevState.selectedOrderToEnter,
                                            "JOB TYPE": val.name.toUpperCase(),
                                          },
                                        }), () => {
                                          this.searchExistingPricingForManualOrder()
                                        })
                                      }
                                      }
                                    />
                                  </Grid>
                                  <Grid item xs={6}>
                                    <TextBox
                                      type="number"
                                      label="Quantity"
                                      value={
                                        this.state.selectedOrderToEnter["QUANTITY"]
                                          ? this.state.selectedOrderToEnter["QUANTITY"]
                                          : ""
                                      }
                                      onChange={(val) => {
                                        let newVal = val.target.value;
                                        this.setState((prevState) => ({
                                          selectedOrderToEnter: {
                                            ...prevState.selectedOrderToEnter,
                                            "QUANTITY": newVal,
                                          },
                                        }));
                                      }}
                                      onKeyDown={(e) => {}}
                                    />{" "}
                                  </Grid>
                                  <Grid item xs={6}>                                
                                    Warehouse:
                                    <DropdownList
                                      filter
                                      data={this.state.allWarehouses?this.state.allWarehouses.map(warehouse => warehouse.name):[]}
                                      textField="name"
                                      value={
                                        this.state.selectedOrderToEnter["WAREHOUSE"]?this.state.selectedOrderToEnter["WAREHOUSE"]:""
                                      }
                                      onChange={(val) =>{
                                        this.setState((prevState) => ({
                                          selectedOrderToEnter: {
                                            ...prevState.selectedOrderToEnter,
                                            "WAREHOUSE": val,
                                          },
                                        }));
                                      }
                                      }
                                      defaultValue=""
                                    />
                                  </Grid>
                                  <Grid item xs={6}>
                                    <Box display="flex" flexDirection="row">
                                      <Box p={2}>
                                        <label className="notes_label">Notes:</label>
                                      </Box>
                                      <Box p={2}>
                                        <textarea className="notes" value={this.state.selectedOrderToEnter["NOTES"]?this.state.selectedOrderToEnter["NOTES"]:""} onChange={(val) => {
                                          let newVal = val.target.value;
                                          this.setState((prevState) => ({
                                            selectedOrderToEnter: {
                                              ...prevState.selectedOrderToEnter,
                                              "NOTES": newVal,
                                            },
                                          }));
                                        }} />
                                      </Box>
                                    </Box>
                                  </Grid>
                                </Grid>
                                <Grid container justify="center" spacing={2}>
                                  <Grid item xs={6}>
                                    {" "}
                                    <SubmitButton
                                      text="Save And Finish"
                                      onClick={ () => {
                                        this.saveOrder()
                                        this.setState({
                                          enterOrderDisplay: false
                                        })
                                      }}
                                    />{" "}
                                  </Grid>
                                  {this.state.selectedOrderToEnterIndex ===
                                    -1 ?
                                    <Grid item xs={6}>
                                      {" "}
                                      <SubmitButton
                                        text="Save And Add Another"
                                        onClick={ () => {
                                          this.saveOrder()
                                          this.clearAddOrder()
                                        }}
                                      />{" "}
                                    </Grid>:<></>}
                                  <Grid item xs={6}>
                                    {" "}
                                    <SubmitButton
                                      text="Cancel"
                                      onClick={() =>
                                        this.setState({
                                          enterOrderDisplay: false,
                                        })
                                      }
                                    />{" "}
                                  </Grid>
                                </Grid>
                              </Container>
                            }
                          />
                        </div>

                        <Grid container spacing={2}></Grid>
                      </Grid>
                    </Container>
                    <PopUp
                      openStateVariable={this.state.showAddAddressPopUp}
                      onCloseFunction={() => {
                        this.setState({ showAddAddressPopUp: false });
                      }}
                      title="Enter the following details for the new address:"
                      largeScreen={this.state.largeScreen}
                      dialogContent={
                        <>
                          <Box
                            display="flex"
                            flexDirection="row"
                            flexWrap="wrap"
                          >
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
                                  this.setInputValue(
                                    "newAddressStateProvince",
                                    value
                                  );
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
                                  this.setInputValue(
                                    "newAddressCountry",
                                    value
                                  );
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
                  </TabPanel>
                </Tabs>
              </TabPanel>
              <TabPanel>
                <Snags />
              </TabPanel>
            </Tabs>
          </div>
        </div>
      </>
    );
  }
}

export default Orders;