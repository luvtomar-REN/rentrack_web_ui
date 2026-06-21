import React from "react";
import { Tab, Tabs, TabList, TabPanel } from "react-tabs";
import "./react-tabs.css";
import { DropdownList } from "react-widgets";
import InputField from "../reusableComponents/InputField";
import SubmitButton from "../reusableComponents/SubmitButton";
import Table from "../reusableComponents/ReactTable";
import Collapsible from "../reusableComponents/Collapsible";
import { alertService } from "../common/alert.service";
import { Box, Checkbox, Container, FormControlLabel, Grid } from "@material-ui/core";
import TextBox from "../reusableComponents/TextBox";
import TableControlled from "../reusableComponents/TableControlled";
import {
  createAndDownloadWorkbook,
  readFileReturnHTML,
  readFileReturnJSON,
} from "../common/excel";

class Products extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      loadedDetails: false,
      tabIndex: 0,
      //All Products tab
      products: [],
      SKUFilter: "",
      descriptionFilter: "",
      showOttawa: true,
      showDallas: true,
      showTN: false,
      productColumns: [
        { Header: "SKU", accessor: "sku" },
        { Header: "Description", accessor: "description" },
        {
          Header: "Dallas Enabled",
          accessor: (row) => {
            return (
              row.enabled[0].enabled_status.status 
            );
          },
        },
        {
          Header: "Ottawa Enabled",
          accessor: (row) => {
            return (
              row.enabled[1].enabled_status.status
            );
          },
        },
        { Header: "Product Type", accessor: "ptype.type" },
        { Header: "LOB", accessor: "lob.description" },
      ],

      //add product tab
      selectedEditingSku: {
        id: -1,
        sku: "Create New",
        enabled: [
          { enabled_status: { id: 1, status: "UNKNOWN" }, location_id: 1 },
          { enabled_status: { id: 1, status: "UNKNOWN" }, location_id: 2 },
        ],
      },
      //Setup State Vars
      productTypes: [],
      sku: "",
      clei7: "",
      nsn: "",
      description: "",
      specialInstructions: "",
      type: "",
      upc: "",
      maxNoOfRepairs: -1,
      isLTD: false,
      isINC: false,
      isTN: false,
      LOBList: [],
      LOB: "",
      OEMPlatformList: [],
      OEMList: [],
      OEMPlatformListFiltered: [],
      OEMListFiltered: [],
      OEMPlatform: "",
      OEM: "",
      platformFilter: "",
      oemFilter: "",
      customerFilter: "",
      EnabledStatusList: [],
      enabled: [
        { enabled_status: { id: 1, status: "UNKNOWN" }, location_id: 1 },
        { enabled_status: { id: 1, status: "UNKNOWN" }, location_id: 2 },
      ],
      enabledDAL: "",
      selectedRevision: {
        name: "Create New",
        id: -1,
      },
      //Pricing State Vars
      PricingLocations: [],
      priceLoc: "",
      CustomerList: [],
      customer: "",
      ContractList: [],
      Contract: "",
      advanceReplacementChecked: false,
      standardPrice: "",
      noFaultFoundChecked: false,
      noFaultFoundPrice: "",
      repairChecked: false,
      repairPrice: "",
      testOnlyChecked: false,
      testOnlyPrice: "",

      //Vendor State Vars
      VendorList: [],
      loadingVendorsTable: false,
      vendor: "",
      vendorSKU: "",
      vendorDescription: "",
      SupportedUnits: ["box", "each"],
      purchUnits: "",
      quantityPerPurch: "",
      stockUnits: "",
      quantityPerStock: "",
      minOrder: "",
      leadTime: "",
      costPer: "",
      CurrencyList: ["CDN", "USD", "EUR", "GBP"],
      currency: "",
      SizeUnits: ["mm", "cm", "m", "inch", "feet"],
      WeightUnits: ["lbs", "g", "kg"],
      sizeUnit: "cm",
      weightUnit: "kg",
      length: "",
      width: "",
      height: "",
      weight: "",

      //Other
      buttonDisabled: false,

      //Product SLA list variables
      slaColumns: [
        { Header: "SLA", accessor: "name" },
      ],
      loadingSLATable: false,
    };
    this.handleInputChange = this.handleInputChange.bind(this);
  }

  async componentDidMount() {
    await this.getProductTypes();
    await this.getProducts(0, 20, ["", ""]);
    await this.getLocations();
    await this.getCustomers();
    //await this.getContracts();
    await this.getVendors(0, 10, [""]);
    await this.getCurrencies();
    await this.getEnabledStatuses();
    await this.getJobs();
    await this.getLobs();
    await this.getPlatforms();
    await this.getOEMs();
    this.setState({ loadedDetails: true, tabIndex: this.props.location.state?this.props.location.state.tabIndex:0 }, () => { // Check if the products page is being landed on via a SKU link in the In Progress tab of the Sales page
      if (this.props.location.state){//After setting the tab index to the Add a Product tab's index, populate the product details in the Product setup
        this.getProducts(0,50,[this.props.location.state.sku,""])
      }
    });
  }

  async getRevisions() {
    try {
      let res = await fetch("/getRevisions", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({ revisionList: result.revisions }, () =>
          this.appendRevisions()
        );
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  appendRevisions() {
    this.state.products.forEach((prod) => {
      prod.revisions = this.state.revisionList.filter(
        (rev) => rev.product_id === prod.id
      );
    });
  }

  async getEnabledLocations() {
    try {
      let res = await fetch("/getEnabledLocations", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.appendEnabledLocations(result.enabledLocation);
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  appendEnabledLocations(enabledLocations) {
    this.state.products.forEach((prod) => {
      prod.enabled = enabledLocations.filter(
        (loc) => loc.product_id === prod.id
      );
    });
  }

  async saveRevision() {
    if (
      (!this.state.newSoftwareRevision && !this.state.newHardwareRevision) ||
      (this.state.newSoftwareRevision === "" &&
        this.state.newHardwareRevision === "") ||
      this.state.selectedEditingSku.id === -1
    ) {
      alertService.warn(
        "Please make sure you have specified the hardware and software revisions"
      );
      return;
    }

    let newRevision = {
      id: this.state.selectedRevision.id,
      softRev:
        this.state.newSoftwareRevision === "" || !this.state.newSoftwareRevision
          ? "Unspecified"
          : this.state.newSoftwareRevision,
      hardRev:
        this.state.newHardwareRevision === "" || !this.state.newHardwareRevision
          ? "Unspecified"
          : this.state.newHardwareRevision,
      prodID: this.state.selectedEditingSku.id,
    };

    try {
      let res = await fetch("/saveRevision", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          newRevision: newRevision,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.getRevisions().then(() => {
          this.setState({
            selectedRevision: this.state.revisionList.filter(
              (rev) =>
                rev.product_id === newRevision.prodID &&
                rev.software_revision === newRevision.softRev &&
                rev.hardware_revision === newRevision.hardRev
            )[0],
          });
        });
        alertService.success("Successfully Added Revision");
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      alertService.error(e);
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
        this.setState({ CurrencyList: result.currencies });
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
        this.setState({ jobsList: result.jobs });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getVendorProduct() {
    try {
      let res = await fetch("/getVendorProduct", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          revision: this.state.selectedRevision,
          vendor: this.state.vendor,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          isPrimary: result.vendorProduct.is_primary_vendor,
          vendorSku: result.vendorProduct.vendor_sku,
          vendorDescription: result.vendorProduct.vendor_description,
          costPer: result.vendorProduct.cost_per_unit,
          currency: this.state.CurrencyList[
            result.vendorProduct.currency_type_id
          ],
          quantityPerPurch: result.vendorProduct.quantity_per_unit,
          minOrder: result.vendorProduct.minimum_order_quantity,
          purchUnits: result.vendorProduct.purchasing_unit,
          stockUnits: result.vendorProduct.stocking_unit,
        });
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
        "SKU",
        "CLEI7",
        "NATO Stock Number",
        "Description",
        "Product Type",
        "UPC",
        "Enabled Status Ottawa",
        "Enabled Status Dallas",
        "Primary Vendor",
        "Default TAT",
        "Default Cost",
        "Line of Business",
        "Platform",
        "Length(cm)",
        "Width(cm)",
        "Height(cm)",
        "Weight(kg)",
        "Special Instructions",
        "Maximum # of Repairs",
        "OEM",
      ],
    ];
    var sampleList = [
      {
        SKU: "Sample SKU",
        CLEI7: "Unspecified",
        NSN: "",
        Description: "A sample sku",
        ProductType: "FINISHED UNIT",
        UPC: "",
        EnabledStatusOttawa: "FULL",
        EnabledStatusDallas: "NO",
        PrimaryVendor: "Joe Mama",
        DefaultTAT: "21",
        DefaultCost: "40",
        LOB: "106",
        Platform: "Can be New Platform",
        Length: "",
        Width: "",
        Height: "",
        Weight: "",
        SpecialInstructions: "",
        MaxNoOfRepairs: "10",
        OEM: "Netscout",
      },
      {
        SKU: "SKU2",
        CLEI7: "1234567",
        NSN: "",
        Description: "A sample sku2",
        ProductType: "FINISHED UNIT",
        UPC: "",
        EnabledStatusOttawa: "UNKNOWN",
        EnabledStatusDallas: "UNKNOWN",
        PrimaryVendor: "Joe Mama",
        DefaultTAT: "21",
        DefaultCost: "40",
        LOB: "0",
        Platform: "platform1337",
        Length: "10",
        Width: "10",
        Height: "10",
        Weight: "2.5",
        SpecialInstructions: "",
        MaxNoOfRepairs: "10",
        OEM: "Extreme Networks",
      },
      {
        SKU: "BigFan",
        CLEI7: "Unspecified",
        NSN: "",
        Description: "a super big fan",
        ProductType: "COMPONENT",
        UPC: "",
        EnabledStatusOttawa: "SUBCO",
        EnabledStatusDallas: "NO",
        PrimaryVendor: "Joe Mama",
        DefaultTAT: "21",
        DefaultCost: "40",
        LOB: "106",
        Platform: "Star Platinum",
        Length: "100",
        Width: "100",
        Height: "100",
        Weight: "10",
        SpecialInstructions: "",
        MaxNoOfRepairs: "10",
        OEM: "Juniper",
      },
      {
        SKU: "DallasEnabledProd",
        CLEI7: "Unspecified",
        NSN: "",
        Description: "a super obscure description",
        ProductType: "FINISHED UNIT",
        UPC: "",
        EnabledStatusOttawa: "NO",
        EnabledStatusDallas: "FULL",
        PrimaryVendor: "Joe Mama",
        DefaultTAT: "21",
        DefaultCost: "40",
        LOB: "111",
        Platform: "Star Platinum",
        Length: "50",
        Width: "100",
        Height: "2",
        Weight: "2.4",
        SpecialInstructions: "",
        MaxNoOfRepairs: "10",
        OEM: "Telamon Corp",
      },
    ];
    sampleList.forEach((prod) => {
      sheetData.push([
        prod.SKU,
        prod.CLEI7,
        prod.NSN,
        prod.Description,
        prod.ProductType,
        prod.UPC,
        prod.EnabledStatusOttawa,
        prod.EnabledStatusDallas,
        prod.PrimaryVendor,
        prod.DefaultTAT,
        prod.DefaultCost,
        prod.LOB,
        prod.Platform,
        prod.Length,
        prod.Width,
        prod.Height,
        prod.Weight,
        prod.SpecialInstructions,
        prod.MaxNoOfRepairs,
        prod.OEM,
      ]);
    });

    var today = new Date();
    var jsonData = {
      workbook:
        "Sample Product List " +
        today.getDate() +
        "-" +
        (today.getMonth() + 1) +
        "-" +
        today.getFullYear() +
        ".xlsx",
      sheets: [{ name: "Products", data: sheetData }],
    };
    createAndDownloadWorkbook(jsonData);
  }

  async updateProductUpload() {
    if (this.state.ProductSheetToUpload) {
      var htmlStr = await readFileReturnHTML(
        this.state.ProductSheetToUpload,
        "Products"
      );
      htmlStr = "<h2>Upload Preview</h2>" + htmlStr;

      this.setState({
        productPreview: htmlStr,
        uploadButtonDisabled: false,
      });
    } else {
      this.setState({
        productPreview: "",
      });
    }
  }

  async addPlatform(name) {
    try {
      let res = await fetch("/addPlatform", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.getPlatforms();
        alertService.success("Successfully Added Platform: " + name);
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  handleInputChange(event) {
    const target = event.target;
    const value = target.type === "checkbox" ? target.checked : target.value;
    const name = target.name;

    this.setState({
      [name]: value,
    });
  }

  applyFilter() {
    this.getProducts(0, this.state.pageSize, [
      this.state.SKUFilter,
      this.state.descriptionFilter,
    ]);
  }

  setInputValue(property, val) {
    this.setState(
      {
        [property]: val,
      },
      () => {
        if (property === "SKUFilter") {
          this.applyFilter();
        }
        if (property === "descriptionFilter") {
          this.applyFilter();
        }
      }
    );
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
      if (result && result.success) {
        this.setState({ EnabledStatusList: result.enabledStatuses });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getProductTypes() {
    try {
      let res = await fetch("/getProductTypes", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({ productTypes: result.productTypes });
      } else if (result && result.success === false) {
        console.log(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getProduct() {
    if (!this.state.targetProduct || this.state.targetProduct === "") {
      return;
    }

    try {
      let res = await fetch("/getProduct", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sku: this.state.sku,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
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
        this.setState({ PricingLocations: result.locations });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getCustomers() {
    try {
      let res = await fetch("/getCustomers", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({ CustomerList: result.customers });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getContracts() {
    try {
      let res = await fetch("/getContracts", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({ ContractList: result.contracts });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getLobs() {
    try {
      let res = await fetch("/getLobs", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({ LOBList: result.lobs });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getPlatforms() {
    try {
      let res = await fetch("/getPlatforms", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({ OEMPlatformList: result.platforms }, () =>
          this.applyPlatformFilter()
        );
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async getOEMs() {
    try {
      let res = await fetch("/getOEMs", {
        method: "get",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({ OEMList: result.oems }, () =>
          this.applyOEMFilter()
        );
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  applyPlatformFilter() {
    this.setState({
      OEMPlatformListFiltered: this.state.OEMPlatformList.filter((platform) =>
        platform.name
          .toUpperCase()
          .includes(this.state.platformFilter.toUpperCase())
      ),
    });
  }

  applyOEMFilter() {
    this.setState({
      OEMListFiltered: this.state.OEMList.filter((oem) =>
        oem.name
          .toUpperCase()
          .includes(this.state.oemFilter.toUpperCase())
      ),
    });
  }

  async getStandard(jobtype) {
    try {
      let res = await fetch("/getStandard", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          revision: this.state.selectedRevision,
          jobtype: jobtype,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          standardPrice: '$'+parseFloat(result.standard.average_cost.substring(1).replace('$','')).toFixed(2).toString(),
          standardDays: result.standard.average_time_in_minutes / 60 / 24,
          currency: result.standard.currency,
        });
      } else if (result && result.success === false) {
        this.setState({
          standardPrice: "",
          standardDays: "",
          currency: "",
        });
      }
    } catch (e) {
      console.log(e);
    }
  }

  async getProducts(pageIndex, pageSize, filters) {
    this.setState({ loadingTable: true, pageSize: pageSize, products: [] });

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
          slaCustomerFilter: this.state.customerFilter.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          products: result.products || [],
          pageCount: Math.ceil(result.total / pageSize),
        }, () => {
          if (this.props.location.state){//After setting the tab index to the Add a Product tab's index, populate the product details in the Product setup
            this.setState({
              selectedEditingSku: this.state.products.map(prod => prod.sku).includes(this.props.location.state.sku)? //if the sku from the In Progress tab of the Sales page exists in the current list of products
              this.state.products[this.state.products.map(prod => prod.sku).indexOf(this.props.location.state.sku)]://update the product creation form to match the sku
              {// or else generate the default form for a new sku
                id: -1,
                sku: "Create New",
                enabled: [
                  {
                    enabled_status: { id: 1, status: "UNKNOWN" },
                    location_id: 1,
                  },
                  {
                    enabled_status: { id: 1, status: "UNKNOWN" },
                    location_id: 2,
                  },
                ],
              }
            }, () => {
              this.updateForm()
            })
          }
        });
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setState({ loadingTable: false });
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
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        this.setState({
          VendorList: result.vendors || [],
          vendorsPageCount: Math.ceil(result.total / pageSize),
          loadingVendorsTable: false,
        });
        if (result.vendors) {
          return result.vendors[0];
        } else {
          this.setState({ loadingVendorsTable: false });
          return false;
        }
      } else if (result && result.success === false) {
        alertService.error(result.msg);
        this.setState({ loadingVendorsTable: false });
        return false;
      }
    } catch (e) {
      console.log(e);
      this.setState({ loadingVendorsTable: false });
      return false;
    }
  }
  async saveStandards(jobtype) {
    if (
      !this.state.currency ||
      this.state.standardDays === "" ||
      this.state.standardPrice === ""
    ) {
      alertService.warn(
        "Please ensure you have selected a currency, and filled out the price and days for the standard."
      );
      return;
    }

    let standard = {
      revision: this.state.selectedRevision,
      currency: this.state.currency,
      price: '$'+parseFloat(this.state.standardPrice.substring(1).replace('$','')).toFixed(2).toString(),
      days: this.state.standardDays,
      jobtype: jobtype,
    };
    try {
      let res = await fetch("/saveStandard", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          standard: standard,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        alertService.success("Successfully added product standard.");
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }
  async saveVendorProduct() {
    if (this.state.selectedRevision.id < 0 || !this.state.vendor) {
      alertService.warn(
        "Please ensure you have filled in all the details and try again."
      );
      return;
    }

    let vendorProductFields = {
      vendor: this.state.vendor,
      vendorSku: this.state.vendorSku,
      vendorDescription: this.state.vendorDescription,
      purchUnits: this.state.purchUnits,
      stockUnits: this.state.stockUnits,
      quantityPerPurch: this.state.quantityPerPurch,
      minOrder: this.state.minOrder,
      costPer: this.state.costPer,
      currency: this.state.currency,
      sizeUnit: this.state.sizeUnit,
      weightUnit: this.state.weightUnit,
      length: this.state.length,
      width: this.state.width,
      height: this.state.height,
      weight: this.state.weight,
    };

    try {
      let res = await fetch("/saveVendorProduct", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vendorProductFields: vendorProductFields,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        if (this.props.location.state) {
          this.props.history.push("/sales", {state: {tabIndex: 2}})
        }
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
  }

  async updateForm() {
    this.setState({
      sku: this.state.selectedEditingSku.sku,
      description: this.state.selectedEditingSku.description,
      type: this.state.selectedEditingSku.ptype,
      manufacturer: this.state.selectedEditingSku.manufacturer,
      LOB: this.state.selectedEditingSku.lob,
      upc: this.state.selectedEditingSku.upc || "",
      maxNoOfRepairs: this.state.selectedEditingSku.maxNoOfRepairs || -1,
      OEMPlatform: this.state.selectedEditingSku.platform,
      OEM: this.state.selectedEditingSku.oem,
      enabled: this.state.selectedEditingSku.enabled,
      length: this.state.selectedEditingSku.length,
      width: this.state.selectedEditingSku.width,
      height: this.state.selectedEditingSku.height,
      weight: this.state.selectedEditingSku.weight,
      sizeUnit: this.state.SizeUnits[1],
      weightUnit: this.state.WeightUnits[2],
      specialInstructions: this.state.selectedEditingSku.specialInstructions,
      selectedRevision: { name: "Create New", id: -1 },
    });
  }

  async saveProduct() {
    if (
      !this.state.sku ||
      this.state.sku === "" ||
      !this.state.description ||
      this.state.description === "" ||
      !this.state.type ||
      this.state.type === "" ||
      !this.state.LOB ||
      !this.state.OEMPlatform ||
      this.state.OEMPlatform === "" ||
      !this.state.OEM ||
      this.state.OEM === "" ||
      ((!this.state.defaultTAT || this.state.defaultTAT === "") &&
        this.state.selectedEditingSku.id === -1) ||
      (!this.state.primaryVendor && this.state.selectedEditingSku.id === -1) ||
      !this.state.enabled
    ) {
      alertService.warn(
        "Please ensure you've filled out all details and try again."
      );
      return;
    }
    this.setState({
      buttonDisabled: true,
    });

    let length = this.state.length;
    let width = this.state.width;
    let height = this.state.height;
    let weight = this.state.weight;

    if (this.state.sizeUnit === "mm") {
      length = length / 10;
      width = width / 10;
      height = height / 10;
    } else if (this.state.sizeUnit === "m") {
      length = length * 100;
      width = width * 100;
      height = height * 100;
    } else if (this.state.sizeUnit === "inch") {
      length = length * 2.54;
      width = width * 2.54;
      height = height * 2.54;
    } else if (this.state.sizeUnit === "feet") {
      length = length * 30.48;
      width = width * 30.48;
      height = height * 30.48;
    }

    if (this.state.weightUnit === "lbs") {
      weight = weight / 2.205;
    } else if (this.state.weightUnit === "g") {
      weight = weight / 1000;
    }

    let clei7 = this.state.clei7;

    if (clei7 === "") {
      clei7 = "Unspecified";
    }

    let requiredFields = {
      originalSKU: this.state.selectedEditingSku,
      sku: this.state.sku,
      description: this.state.description,
      type: this.state.type,
      upc: this.state.upc,
      maxNoOfRepairs: this.state.maxNoOfRepairs,
      enabled: this.state.enabled,
      clei7: clei7,
      nsn: this.state.nsn,
      primaryVendor: this.state.primaryVendor,
      defaultTAT: this.state.defaultTAT,
      defaultCost: this.state.defaultCost,
      lob: this.state.LOB,
      platform: this.state.OEMPlatform,
      oem: this.state.OEM,
      length: length,
      width: width,
      height: height,
      weight: weight,
      specialInstructions: this.state.specialInstructions,
    };

    try {
      let res = await fetch("/saveProduct", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requiredFields: requiredFields,
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        alertService.success("Successfully saved product.");
        if (this.props.location.state) {
          this.props.history.push("/sales", {state: {tabIndex: 2}})
        } else {
          this.getProducts(0, 50, ["", ""]);
        }
      } else if (result && result.success === false) {
        alertService.error(result.msg);
      }
    } catch (e) {
      console.log(e);
    }
    this.setState({
      buttonDisabled: false,
    });
  }

  async addProductFromObject(requiredFields) {
    try {
      let res = await fetch("/saveProduct", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requiredFields: requiredFields,
        }),
      });

      let result = await res.json();
      if (result.success === true) {
        return true;
      } else if (result.success === false) {
        alertService.error("SKU " + requiredFields.sku + " with description '" + requiredFields.description + "' was not entered - " + result.msg);
        return false;
      }
    } catch (e) {
      console.log(e);
      return false;
    }
  }

  async handleProductUpload() {
    if (this.state.ProductSheetToUpload) {
      let productsFromSheet = await readFileReturnJSON(
        this.state.ProductSheetToUpload,
        "Products"
      );
      let promises = [];
      productsFromSheet.forEach((product) => {
        promises.push(
          new Promise((resolve, reject) =>
            this.getVendors(0, 50, [product["Primary Vendor"]]).then(
              (vendor) => {
                if (
                  product.SKU !== "" &&
                  productsFromSheet.filter((prod) => prod.SKU === product.SKU)
                    .length === 1 &&
                  product.Description !== "" &&
                  product["Enabled Status Ottawa"] !== "" &&
                  this.state.EnabledStatusList.some(
                    (status) =>
                      status.status === product["Enabled Status Ottawa"]
                  ) &&
                  product["Enabled Status Dallas"] !== "" &&
                  this.state.EnabledStatusList.some(
                    (status) =>
                      status.status === product["Enabled Status Dallas"]
                  ) &&
                  product["Default TAT"] !== "" &&
                  !isNaN(product["Default TAT"]) &&
                  ((product["Default Cost"] !== "" &&
                    !isNaN(product["Default Cost"])) ||
                    product["Default Cost"] === "") &&
                  product["Line of Business"] !== "" &&
                  this.state.LOBList.some(
                    (lob) => lob.lob === parseInt(product["Line of Business"])
                  ) &&
                  product.Platform !== "" &&
                  product.OEM !== ""
                ) {
                  this.getPlatform(product.Platform)
                    .then((platform) => {
                      if (platform) {
                        this.getOEM(product.OEM)
                        .then((oem) => {
                          if (oem){
                            let success = this.addProductFromObject({
                              originalSKU: { id: -1 },
                              sku: product.SKU,
                              description: product.Description,
                              type: this.state.productTypes.filter(
                                (type) => type.type === product["Product Type"]
                              )[0],
                              upc: product.UPC,
                              maxNoOfRepairs: product["Maximum # of Repairs"],
                              enabled: [
                                {
                                  location_id: 1,
                                  enabled_status: this.state.EnabledStatusList.filter(
                                    (status) =>
                                      status.status ===
                                      product["Enabled Status Ottawa"]
                                  )[0],
                                },
                                {
                                  location_id: 2,
                                  enabled_status: this.state.EnabledStatusList.filter(
                                    (status) =>
                                      status.status ===
                                      product["Enabled Status Dallas"]
                                  )[0],
                                },
                              ],
                              clei7: product.CLEI7,
                              nsn: product["NATO Stock Number"],
                              primaryVendor: vendor,
                              defaultTAT: product["Default TAT"],
                              defaultCost: product["Default Cost"],
                              lob: this.state.LOBList.filter(
                                (lob) =>
                                  lob.lob === parseInt(product["Line of Business"])
                              )[0]?this.state.LOBList.filter(
                                (lob) =>
                                  lob.lob === parseInt(product["Line of Business"])
                              )[0]:this.state.LOBList[0],//The first LOB entry is UNKNOWN
                              platform: platform,
                              length: product.Length,
                              width: product.Width,
                              height: product.Height,
                              weight: product.Weight,
                              specialInstructions: product["Special Instructions"],
                              oem: oem,
                            });
                            resolve(success);
                          }
                          else {
                            resolve(false);
                          }
                        })
                      } else {
                        resolve(false);
                      }
                    })
                    .catch((error) => {
                      console.log(error);
                      resolve(false);
                    });
                } else {
                  resolve(false);
                }
              }
            )
          )
        );
      });

      Promise.all(promises).then((values) => {
        console.log(values);
        if (!values.includes(false) && values.includes(true)) {
          alertService.success("Successfully added all products!");
        } else if (!values.includes(true)) {
          alertService.error(
            "No products were added. Please verify that the input sheet was in the correct format, does not contain existing products, and the first sheet was called Products."
          );
        } else {
          productsFromSheet.forEach((product, index) => {
            if (!values[index]) {
              alertService.error(
                "The following product (" +
                  product.SKU +
                  ", line: " +
                  (index + 2) +
                  ") was unable to be added please verify the input and try again"
              );
            }
          });
          alertService.success(
            "The rest of the products in the upload were succesfully added."
          );
        }
      });
    }
  }
  async getPlatform(platform) {
    return new Promise((resolve, reject) => {
      if (this.state.OEMPlatformList.some((p) => p.name.toUpperCase() === platform.toUpperCase())) {
        resolve(
          this.state.OEMPlatformList.filter((p) => p.name.toUpperCase() === platform.toUpperCase())[0]
        );
      } else {
        let newPlat = this.addPlatformFromObject(platform);
        if (newPlat.name) {
          resolve(newPlat);
        } else {
          resolve({id: 1, name: "UNKNOWN"});
          //reject("An error occurred while inserting the product.");
        }
      }
    });
  }
  async getOEM(oem) {
    return new Promise((resolve, reject) => {
      if (this.state.OEMList.some((o) => o.name.toUpperCase() === oem.toUpperCase())) {
        resolve(
          this.state.OEMList.filter((o) => o.name.toUpperCase() === oem.toUpperCase())[0]
        );
      }
    });
  }

  async addPlatformFromObject(name) {
    try {
      let res = await fetch("/addPlatform", {
        method: "post",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.replace("'","''"),
        }),
      });

      let result = await res.json();
      if (result && result.success) {
        let rev = { id: result.id, name: name };
        return rev;
      } else if (result && result.success === false) {
        return false;
      }
    } catch (e) {
      console.log(e);
      return false;
    }
  }

  render() {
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
            onSelect={(index) => this.setState({ tabIndex: index })}
          >
            <TabList>
              <Tab>All Products</Tab>
              <Tab>Add a Product</Tab>
              <Tab>Mass Upload</Tab>
            </TabList>
            <TabPanel>
              <div className="box stretch">
                <h1>Products List:</h1>
                <div className="box">
                  Filters: <br />
                  <div className="grid1row">
                    <div className="grid2by2">
                      <div>SKU:</div>
                      <div>Description:</div>
                      <InputField
                        type="text"
                        placeholder="SKU"
                        value={this.state.SKUFilter ? this.state.SKUFilter : ""}
                        onChange={(val) => this.setInputValue("SKUFilter", val)}
                        onKeyDown={(e) => {}}
                      />
                      <InputField
                        type="text"
                        placeholder="Description"
                        value={
                          this.state.descriptionFilter
                            ? this.state.descriptionFilter
                            : ""
                        }
                        onChange={(val) =>
                          this.setInputValue("descriptionFilter", val)
                        }
                        onKeyDown={(e) => {}}
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <TableControlled
                    columns={this.state.productColumns}
                    data={this.state.products}
                    fetchData={(pageIndex, pageSize, filters) =>
                      this.getProducts(pageIndex, pageSize, filters)
                    }
                    pageCount={this.state.pageCount}
                    pageSize={this.state.pageSize}
                    filters={[
                      this.state.SKUFilter,
                      this.state.descriptionFilter,
                    ]}
                    loading={this.state.loadingTable}
                    getRowProps={(row) => ({
                      className: "clickable",
                      onClick: () => {
                        this.setState(
                          {
                            selectedEditingSku: this.state.products[row.index],
                            tabIndex: 1,
                          },
                          () => this.updateForm()
                        );
                      },
                    })}
                  />
                </div>
              </div>
            </TabPanel>
            <TabPanel>
              <h1>Product Creation</h1>

              <div className="grid2by2">
                Editing Product:
                <DropdownList
                  filter
                  data={[
                    {
                      id: -1,
                      sku: "Create New",
                      enabled: [
                        {
                          enabled_status: { id: 1, status: "UNKNOWN" },
                          location_id: 1,
                        },
                        {
                          enabled_status: { id: 1, status: "UNKNOWN" },
                          location_id: 2,
                        },
                      ],
                    },
                  ].concat(this.state.products)}
                  textField="sku"
                  value={
                    this.state.selectedEditingSku || {
                      sku: "Create New",
                      id: -1,
                    }
                  }
                  minLength={3}
                  onSearch={(searchTerm) =>
                    this.getProducts(0, 50, [searchTerm, ""])
                  }
                  onChange={(val) =>
                    this.setState({ selectedEditingSku: val }, () => {
                      this.updateForm();
                    })
                  }
                />
              </div>

              <div className="descriptor">
                Please fill in all required fields to create a product. Required
                fields will have a * beside them. If you select an existing
                product from the drop down you can edit instead.
              </div>

              <Collapsible
                closedContainerClass="box stretch"
                closed={
                  <div className="grid2by2">
                    <h2 className="required">Product Setup</h2>

                    <div className="centered">
                      {" "}
                      <i className="fas fa-plus"></i>{" "}
                    </div>
                  </div>
                }
                key={this.state.selectedEditingSku.id}
                containerClass="transparent box stretch"
                open={
                  <div>
                    <h1 className="required">Product Setup</h1>
                    <Container maxWidth={false}>
                      <Grid container justify="center" spacing={2}>
                        <Grid item xs={3}>
                          <TextBox
                            required
                            type="text"
                            label="SKU"
                            value={this.state.sku ? this.state.sku : ""}
                            onChange={(val) =>
                              this.setInputValue("sku", val.target.value)
                            }
                            onKeyDown={(e) => {}}
                          />
                        </Grid>
                        <Grid item xs={3}>
                          <TextBox
                            type="text"
                            label="CLEI7"
                            value={this.state.clei7 ? this.state.clei7 : ""}
                            onChange={(val) =>
                              this.setInputValue("clei7", val.target.value)
                            }
                            onKeyDown={(e) => {}}
                          />
                        </Grid>
                        <Grid item xs={3}>
                          <TextBox
                            type="text"
                            label="NATO Stock Number"
                            value={this.state.nsn ? this.state.nsn : ""}
                            onChange={(val) =>
                              this.setInputValue("nsn", val.target.value)
                            }
                            onKeyDown={(e) => {}}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextBox
                            required
                            type="text"
                            label="Description"
                            value={
                              this.state.description
                                ? this.state.description
                                : ""
                            }
                            onChange={(val) =>
                              this.setInputValue(
                                "description",
                                val.target.value
                              )
                            }
                            onKeyDown={(e) => {}}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextBox
                            type="text"
                            label="Special Instructions"
                            value={
                              this.state.specialInstructions
                                ? this.state.specialInstructions
                                : ""
                            }
                            onChange={(val) =>
                              this.setInputValue(
                                "specialInstructions",
                                val.target.value
                              )
                            }
                            onKeyDown={(e) => {}}
                          />
                        </Grid>

                        {this.state.selectedEditingSku.id !== -1 ? (
                          <div></div>
                        ) : (
                          <Grid item xs={4}>
                            <TextBox
                              required
                              type="number"
                              min="0.00"
                              step="0.01"
                              label="Default TAT"
                              endAdornment="Days"
                              helperText="AP Build Days"
                              value={
                                this.state.defaultTAT
                                  ? this.state.defaultTAT
                                  : ""
                              }
                              onChange={(val) =>
                                this.setState({ defaultTAT: val.target.value })
                              }
                              onKeyDown={(e) => {}}
                            />
                          </Grid>
                        )}

                        <Grid item xs={4}>
                          <div className="required">Line of Business:</div>
                          <DropdownList
                            data={this.state.LOBList}
                            containerClassName="dropdown-list"
                            textField={(item) =>
                              item.lob + "|" + item.description
                            }
                            value={this.state.LOB}
                            filter
                            onChange={(val) => this.setInputValue("LOB", val)}
                          />
                        </Grid>
                        <Grid item xs={4}>
                          <div className="required">Platform:</div>
                          <DropdownList
                            filter
                            containerClassName="dropdown-list"
                            allowCreate
                            data={this.state.OEMPlatformList}
                            onCreate={(val) => this.addPlatform(val)}
                            textField="name"
                            placeholder="Platform"
                            value={
                              this.state.OEMPlatform
                                ? this.state.OEMPlatform
                                : { name: "", id: -1 }
                            }
                            onChange={(val) =>
                              this.setState({ OEMPlatform: val })
                            }
                            onKeyDown={(e) => {}}
                          />
                        </Grid>
                        <Grid item xs={4}>
                          <div className="required">OEM:</div>
                          <DropdownList
                            filter
                            containerClassName="dropdown-list"
                            allowCreate
                            data={this.state.OEMList}
                            textField="name"
                            placeholder="OEM"
                            value={
                              this.state.OEM
                                ? this.state.OEM
                                : { name: "", id: -1 }
                            }
                            onChange={(val) =>
                              this.setState({ OEM: val })
                            }
                            onKeyDown={(e) => {}}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <div className="required">Enablement Ottawa:</div>
                          <DropdownList
                            filter
                            containerClassName="dropdown-list"
                            textField="status"
                            data={this.state.EnabledStatusList}
                            value={this.state.enabled[1].enabled_status || ""}
                            onChange={(val) =>
                              this.setState({
                                enabled: [
                                  this.state.enabled[0],
                                  {
                                    enabled_status: val,
                                    location_id: this.state.enabled[1]
                                      .location_id,
                                    product_id: this.state.enabled[1]
                                      .product_id,
                                  },
                                ],
                              })
                            }
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <div className="required">Enablement Dallas:</div>
                          <DropdownList
                            filter
                            containerClassName="dropdown-list"
                            textField="status"
                            data={this.state.EnabledStatusList}
                            value={this.state.enabled[0].enabled_status || ""}
                            onChange={(val) =>
                              this.setState(
                                {
                                  enabled: [
                                    {
                                      enabled_status: val,
                                      location_id: this.state.enabled[0]
                                        .location_id,
                                      product_id: this.state.enabled[0]
                                        .product_id,
                                    },
                                    this.state.enabled[1],
                                  ],
                                },
                                () => {
                                  console.log(this.state.enabled[0]);
                                }
                              )
                            }
                          />
                        </Grid>
                        <Grid item xs={6}>
                          {" "}
                          <div className="required">Product Type:</div>
                          <DropdownList
                            filter
                            containerClassName="dropdown-list"
                            data={this.state.productTypes}
                            textField="type"
                            value={this.state.type}
                            onChange={(val) => this.setInputValue("type", val)}
                          />
                        </Grid>
                        {this.state.selectedEditingSku.id !== -1 ? (
                          <div></div>
                        ) : (
                          <Grid item xs={6}>
                            <div className="required">Primary Vendor:</div>
                            <DropdownList
                              data={this.state.VendorList}
                              containerClassName="dropdown-list"
                              textField="name"
                              filter
                              value={this.state.primaryVendor || ""}
                              onSearch={(searchTerm) =>
                                this.getVendors(0, 50, [searchTerm])
                              }
                              onChange={(val) =>
                                this.setState({ primaryVendor: val })
                              }
                            />
                          </Grid>
                        )}
                        <Grid item xs={6}>
                          <TextBox
                            type="text"
                            label="UPC"
                            value={this.state.upc ? this.state.upc : ""}
                            onChange={(val) =>
                              this.setInputValue("upc", val.target.value)
                            }
                            onKeyDown={(e) => {}}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextBox
                            type="number"
                            label="Maximum # of Repairs"
                            value={this.state.maxNoOfRepairs !== -1 ? this.state.maxNoOfRepairs : ""}
                            onChange={(val) =>
                              this.setInputValue("maxNoOfRepairs", val.target.value===""?-1:val.target.value)
                            }
                            onKeyDown={(e) => {}}
                          />
                        </Grid>
                        {this.state.selectedEditingSku.id !== -1 ? (
                          <div></div>
                        ) : (
                          <Grid item xs={6}>
                            <TextBox
                              type="number"
                              min="0.00"
                              step="0.01"
                              label="Default Cost"
                              startAdornment="$"
                              value={
                                this.state.defaultCost
                                  ? this.state.defaultCost
                                  : ""
                              }
                              onChange={(val) =>
                                this.setState({ defaultCost: val.target.value })
                              }
                              onKeyDown={(e) => {}}
                            />
                          </Grid>
                        )}

                        <Grid item xs={12}>
                          {" "}
                          <h3 className="centered">
                            Dimension Specifications:
                          </h3>{" "}
                        </Grid>
                        <Grid item xs={9}>
                          {" "}
                          <div>Size Units:</div>
                          <DropdownList
                            dropUp
                            containerClassName="dropdown-list"
                            data={this.state.SizeUnits}
                            value={this.state.sizeUnit}
                            onChange={(val) => {
                              this.setInputValue("sizeUnit", val);
                            }}
                          />
                        </Grid>

                        <Grid item xs={3}>
                          <div>Weight Units:</div>
                          <DropdownList
                            dropUp
                            containerClassName="dropdown-list"
                            data={this.state.WeightUnits}
                            value={this.state.weightUnit}
                            onChange={(val) => {
                              this.setInputValue("weightUnit", val);
                            }}
                          />
                        </Grid>
                        <Grid item xs={3}>
                          <TextBox
                            type="number"
                            label="Length"
                            endAdornment={this.state.sizeUnit}
                            value={this.state.length || ""}
                            onChange={(val) =>
                              this.setInputValue("length", val.target.value)
                            }
                            onKeyDown={() => {}}
                          />
                        </Grid>
                        <Grid item xs={3}>
                          <TextBox
                            type="number"
                            label="Width"
                            endAdornment={this.state.sizeUnit}
                            value={this.state.width}
                            onChange={(val) =>
                              this.setInputValue("width", val.target.value)
                            }
                            onKeyDown={() => {}}
                          />
                        </Grid>
                        <Grid item xs={3}>
                          <TextBox
                            type="number"
                            label="Height"
                            endAdornment={this.state.sizeUnit}
                            value={this.state.height}
                            onChange={(val) =>
                              this.setInputValue("height", val.target.value)
                            }
                            onKeyDown={() => {}}
                          />
                        </Grid>
                        <Grid item xs={3}>
                          <TextBox
                            type="text"
                            label="Weight"
                            endAdornment={this.state.weightUnit}
                            value={this.state.weight}
                            onChange={(val) => {
                              this.setInputValue("weight", val.target.value);
                            }}
                            onKeyDown={() => {}}
                          />
                        </Grid>
                      </Grid>
                    </Container>
                    <SubmitButton
                      text="Save"
                      disabled={this.state.buttonDisabled}
                      onClick={() => {
                        this.saveProduct();
                      }}
                    />
                  </div>
                }
              />

              <Collapsible
                disabled={this.state.selectedEditingSku.id < 0}
                closedContainerClass="box stretch"
                closed={
                  <div
                    className={
                      "grid2by2" +
                      (this.state.selectedEditingSku.id < 0
                        ? " not-allowed"
                        : "")
                    }
                  >
                    <h2>Product Revisions</h2>{" "}
                    <div className="centered">
                      {" "}
                      <i className="fas fa-plus"></i>{" "}
                    </div>
                  </div>
                }
                key={this.state.selectedEditingSku.id + 1}
                disabledMessage="Please select a SKU from the drop down to add or edit revisions"
                containerClass="transparent box stretch"
                open={
                  <div>
                    <Container style={{ display: "auto" }} maxWidth={false}>
                      <Grid
                        container
                        justify="center"
                        spacing={2}
                        style={{ margin: "auto", padding: "none" }}
                      >
                        <Grid item xs={12}>
                          <h1>Product Revisions Setup</h1>
                        </Grid>
                        <Grid item>Editing Revision: </Grid>
                        <Grid item xs={8}>
                          {" "}
                          <DropdownList
                            data={
                              this.state.selectedEditingSku.id !== -1
                                ? this.state.selectedEditingSku.revisions.concat(
                                    {
                                      name: "Create New",
                                      id: -1,
                                    }
                                  )
                                : [""]
                            }
                            containerClassName="dropdown-list"
                            value={this.state.selectedRevision}
                            textField="name"
                            onChange={(val) => {
                              this.setInputValue("selectedRevision", val);
                              this.setState({
                                newHardwareRevision: val.hardware_revision,
                                newSoftwareRevision: val.software_revision,
                              });
                            }}
                          />{" "}
                        </Grid>
                        <Grid item xs={5}>
                          <TextBox
                            id="outlined-basic"
                            key="hardware rev"
                            label="Hardware Revision"
                            value={this.state.newHardwareRevision || ""}
                            onChange={(val) =>
                              this.setState({
                                newHardwareRevision: val.target.value,
                              })
                            }
                            onKeyDown={() => {}}
                          />
                        </Grid>
                        <Grid item xs={5}>
                          <TextBox
                            id="outlined-basic"
                            key="software rev"
                            label="Software Revision"
                            value={this.state.newSoftwareRevision || ""}
                            onChange={(val) =>
                              this.setState({
                                newSoftwareRevision: val.target.value,
                              })
                            }
                            onKeyDown={() => {}}
                          />
                        </Grid>
                      </Grid>
                    </Container>

                    <SubmitButton
                      text={"Save Revision"}
                      disabled={this.state.buttonDisabled}
                      onClick={() => {
                        this.saveRevision();
                      }}
                    />
                  </div>
                }
              />

              <Collapsible
                closedContainerClass="box stretch"
                closed={
                  <div
                    className={
                      "grid2by2" +
                      (this.state.selectedEditingSku.id < 0
                        ? " not-allowed"
                        : "")
                    }
                  >
                    <h2>Product Vendor Setup</h2>{" "}
                    <div className="centered">
                      {" "}
                      <i className="fas fa-plus"></i>{" "}
                    </div>
                  </div>
                }
                key={this.state.selectedEditingSku.id + 2}
                disabled={this.state.selectedEditingSku.id < 0}
                disabledMessage="Please select a SKU from the drop down to add Vendor Product Details"
                containerClass="transparent box stretch"
                open={
                  <Container maxWidth={false}>
                    <Grid container spacing={2} justify="center">
                      <Grid item xs={12}>
                        {" "}
                        <h1 className="centered">Product Vendor Setup</h1>{" "}
                      </Grid>
                      <Grid item xs={4}>
                        Select Revision:{" "}
                      </Grid>
                      <Grid item xs={8}>
                        {" "}
                        <DropdownList
                          data={
                            this.state.selectedEditingSku.id !== -1
                              ? this.state.selectedEditingSku.revisions
                              : [""]
                          }
                          value={
                            this.state.selectedRevision.id === -1
                              ? ""
                              : this.state.selectedRevision
                          }
                          textField="name"
                          containerClassName="dropdown-list"
                          onChange={(val) => {
                            this.setState({ selectedRevision: val }, () => {
                              if (
                                this.state.vendor &&
                                this.state.selectedRevision
                              ) {
                                this.getVendorProduct();
                              }
                            });
                            this.setState({
                              newHardwareRevision: val.hardware_revision,
                              newSoftwareRevision: val.software_revision,
                            });
                          }}
                        />{" "}
                      </Grid>
                      <Grid item xs={4}>
                        Select a Vendor:{" "}
                      </Grid>
                      <Grid item xs={4}>
                        <DropdownList
                          filter
                          containerClassName="dropdown-list"
                          data={this.state.VendorList}
                          value={this.state.vendor}
                          textField="name"
                          onSearch={(searchTerm) =>
                            this.getVendors(0, 50, [searchTerm])
                          }
                          onChange={(val) =>
                            this.setState({ vendor: val }, () => {
                              if (
                                this.state.vendor &&
                                this.state.selectedRevision
                              ) {
                                this.getVendorProduct();
                              }
                            })
                          }
                        />
                      </Grid>
                      <Grid item xs={4}>
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={this.state.isPrimary || false}
                              onChange={(event) =>
                                this.setState({
                                  isPrimary: event.target.checked,
                                })
                              }
                              inputProps={{ "aria-label": "primary checkbox" }}
                            />
                          }
                          label="Is Primary Vendor:"
                          labelPlacement="start"
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <TextBox
                          label="Vendor SKU"
                          value={
                            this.state.vendorSKU ? this.state.vendorSKU : ""
                          }
                          onChange={(event) =>
                            this.setInputValue("vendorSKU", event.target.value)
                          }
                          onKeyDown={() => {}}
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <TextBox
                          label="Vendor Product Description"
                          value={this.state.vendorDescription}
                          onChange={(event) =>
                            this.setInputValue(
                              "vendorDescription",
                              event.target.value
                            )
                          }
                          onKeyDown={() => {}}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <div className="centered">
                          <h3>Purchasing Details</h3>
                        </div>
                      </Grid>
                      <Grid item xs={6}>
                        <div>Purchasing Unit:</div>
                        <DropdownList
                          dropUp
                          containerClassName="dropdown-list"
                          data={this.state.SupportedUnits}
                          onChange={(val) => {
                            this.setInputValue("purchUnits", val);
                          }}
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <div>Stocking Unit:</div>
                        <DropdownList
                          dropUp
                          containerClassName="dropdown-list"
                          data={this.state.SupportedUnits}
                          onChange={(val) => {
                            this.setInputValue("stockUnits", val);
                          }}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextBox
                          label={
                            "Quantity Per Purchased " + this.state.purchUnits
                          }
                          endAdornment={"Stocked " + this.state.stockUnits}
                          value={this.state.quantityPerPurch}
                          onChange={(event) =>
                            this.setInputValue(
                              "quantityPerPurch",
                              event.target.value
                            )
                          }
                          onKeyDown={() => {}}
                        />
                      </Grid>
                      <Grid item xs={4}>
                        <TextBox
                          label="Minimum Order Quantity"
                          value={this.state.minOrder}
                          onChange={(event) =>
                            this.setInputValue("minOrder", event.target.value)
                          }
                          onKeyDown={() => {}}
                        />
                      </Grid>

                      <Grid item xs={4}>
                        <TextBox
                          label={"Cost per " + this.state.purchUnits}
                          startAdornment="$"
                          endAdornment={"/" + this.state.purchUnits}
                          value={this.state.costPer}
                          onChange={(event) =>
                            this.setInputValue("costPer", event.target.value)
                          }
                          onKeyDown={() => {}}
                        />
                      </Grid>
                      <Grid item xs={4}>
                        <div>Currency:</div>
                        <DropdownList
                          dropUp
                          containerClassName="dropdown-list"
                          data={this.state.CurrencyList}
                          textField="name"
                          onChange={(val) => {
                            this.setInputValue("currency", val);
                          }}
                        />
                      </Grid>
                    </Grid>

                    <SubmitButton
                      text="Save"
                      disabled={this.state.buttonDisabled}
                      onClick={() => {
                        this.saveVendorProduct();
                      }}
                    />
                  </Container>
                }
              />

              <Collapsible
                disabled={this.state.selectedEditingSku.id < 0}
                closedContainerClass="box stretch"
                closed={
                  <div
                    className={
                      "grid2by2" +
                      (this.state.selectedEditingSku.id < 0
                        ? " not-allowed"
                        : "")
                    }
                  >
                    <h2>Product Standards Setup</h2>{" "}
                    <div className="centered">
                      {" "}
                      <i className="fas fa-plus"></i>{" "}
                    </div>
                  </div>
                }
                key={this.state.selectedEditingSku.id + 3}
                disabledMessage="Please select a SKU from the drop down to add Product Pricing Details"
                containerClass="transparent box stretch"
                open={
                  <div>
                    <Container maxWidth={false}>
                      <Grid container spacing={2}>
                        <Grid item xs={12}>
                          <h1 className="centered">Product Standards Setup</h1>
                        </Grid>
                      </Grid>
                    </Container>
                    <Tabs
                      onSelect={(index) => {
                        if (this.state.selectedRevision.id !== -1) {
                          this.getStandard(this.state.jobsList[index]);
                        }
                      }}
                    >
                      <TabList>
                        {this.state.jobsList.map((job, index) => {
                          return <Tab key={index}>{job.name}</Tab>;
                        })}
                      </TabList>
                      {this.state.jobsList.map((job, index) => {
                        return (
                          <TabPanel key={"panel" + index} className="stretch">
                            <Container maxWidth={false}>
                              <Grid container spacing={3}>
                                <Grid item xs={4}>
                                  Select Revision:{" "}
                                </Grid>
                                <Grid item xs={8}>
                                  {" "}
                                  <DropdownList
                                    data={
                                      this.state.selectedEditingSku.id !== -1
                                        ? this.state.selectedEditingSku
                                            .revisions
                                        : [""]
                                    }
                                    containerClassName="dropdown-list"
                                    value={
                                      this.state.selectedRevision.id === -1
                                        ? ""
                                        : this.state.selectedRevision
                                    }
                                    textField="name"
                                    onChange={(val) => {
                                      this.setState(
                                        { selectedRevision: val },
                                        () => {
                                          this.getStandard(job);
                                        }
                                      );
                                    }}
                                  />{" "}
                                </Grid>
                                <Grid item xs={12}>
                                  <div>Currency:</div>
                                  <DropdownList
                                    data={this.state.CurrencyList}
                                    textField="name"
                                    containerClassName="dropdown-list"
                                    value={this.state.currency}
                                    onChange={(val) => {
                                      this.setInputValue("currency", val);
                                    }}
                                  />
                                </Grid>

                                <Grid item xs={6}>
                                  <TextBox
                                    type="number"
                                    min="0.00"
                                    step="0.01"
                                    label={job.name + " Price"}
                                    startAdornment="$"
                                    endAdornment={
                                      this.state.currency.name || ""
                                    }
                                    value={
                                      this.state.standardPrice
                                        ? '$'+parseFloat(this.state.standardPrice.substring(1).replace('$','')).toFixed(2).toString()
                                        : ""
                                    }
                                    onChange={(event) =>
                                      this.setInputValue(
                                        "standardPrice",
                                        '$'+parseFloat(event.target.value.substring(1).replace('$','')).toFixed(2).toString()
                                      )
                                    }
                                    onKeyDown={(e) => {}}
                                  />{" "}
                                </Grid>
                                <Grid item xs={6}>
                                  <TextBox
                                    type="number"
                                    label={job.name + " Average TAT Days"}
                                    value={
                                      this.state.standardDays
                                        ? this.state.standardDays
                                        : ""
                                    }
                                    onChange={(event) =>
                                      this.setState({
                                        standardDays: event.target.value,
                                      })
                                    }
                                    onKeyDown={(e) => {}}
                                  />
                                </Grid>
                              </Grid>
                            </Container>
                            <SubmitButton
                              text={"Save " + job.name + " Standards"}
                              disabled={this.state.buttonDisabled}
                              onClick={() => {
                                this.saveStandards(job);
                              }}
                            />
                          </TabPanel>
                        );
                      })}
                    </Tabs>
                  </div>
                }
              />

              <Collapsible
                disabled={this.state.selectedEditingSku.id < 0}
                closedContainerClass="box stretch"
                closed={
                  <div
                    className={
                      "grid2by2" +
                      (this.state.selectedEditingSku.id < 0
                        ? " not-allowed"
                        : "")
                    }
                  >
                    <h2>Associated SLAs</h2>{" "}
                    <div className="centered">
                      {" "}
                      <i className="fas fa-plus"></i>{" "}
                    </div>
                  </div>
                }
                key={this.state.selectedEditingSku.id + 4}
                disabledMessage="Please select a SKU from the drop down to view associated SLAs"
                containerClass="transparent box stretch"
                open={
                  <Box display="flex" flexDirection="column" justifyContent="space-around">
                    <Box p={2}>
                      <h3>Associated SLAs</h3>
                    </Box>
                    <Box p={2} display="flex" flexDirection="row" justifyContent="space-around">
                      <Box>
                        <span>Customer Filter:</span>
                      </Box>
                      <Box width={200}>
                        <DropdownList
                          data={this.state.CustomerList.map(cust => cust.name)}
                          containerClassName="dropdown-list"
                          value={this.state.customerFilter}
                          onChange={(val) => {
                            this.setInputValue("customerFilter", val);
                          }}
                        />
                      </Box>
                    </Box>
                    <Box p={2}>
                      <Table
                        linkColumns={[{Header: 'SLA', path: "/sales", props:{tabIndex: 3, hidden: false,}}]}
                        columns={this.state.slaColumns}
                        data={this.state.selectedEditingSku.slas?this.state.selectedEditingSku.slas:[]}
                        getRowProps={(row) => ({
                          className: "clickable",
                          onClick: () => {
                          },
                        })}
                      />    
                    </Box>
                  </Box>
                }
              />
            </TabPanel>
            <TabPanel>
              <h1>Mass Upload Products</h1>

              <Container maxWidth={false}>
                <Grid container justify="center" spacing={2}>
                  <Grid item xs={6}>
                    <p className="box stretch">
                      The spreadsheet upload must match the format in the
                      example spreadsheet. Each product must include the SKU,
                      CLEI7, Description, Product Type, Enablement Status
                      Ottawa, Enablement Status Dallas, Primary Vendor, Default
                      TAT, Line of Business, Platform and OEM. <br /> <br /> The tables
                      below are meant as a reference for Product Type,
                      Enablement Status, Vendor Names, and LOB's. If a value not
                      on the list is entered for those columns the entire upload
                      will fail. The Platforms table is meant as a reference for
                      existing platforms but new ones can be entered into the
                      spreadsheet.
                    </p>
                  </Grid>
                  <Grid item xs={6}>
                    <div className="box stretch">
                      <div>
                        <SubmitButton
                          text="Download Sample Spreadsheet"
                          onClick={() => this.downloadSampleSheet()}
                        />
                      </div>

                      <div className="mb-3">
                        <label htmlFor="formFile" className="form-label">
                          Upload Product Sheet
                        </label>
                        <input
                          className="form-control"
                          type="file"
                          id="formFile"
                          onChange={(event) =>
                            this.setState(
                              {
                                ProductSheetToUpload: event.target.files[0],
                              },
                              () => this.updateProductUpload()
                            )
                          }
                        />
                      </div>
                      <SubmitButton
                        text="Submit Uploaded File"
                        onClick={() => this.handleProductUpload()}
                      />
                    </div>
                  </Grid>
                  {this.state.productPreview ? (
                    <div
                      className="table-dark box stretch"
                      dangerouslySetInnerHTML={{
                        __html: this.state.productPreview,
                      }}
                    ></div>
                  ) : (
                    ""
                  )}

                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <div className="box stretch">
                        <h2>Product Types</h2>
                        <Table
                          data={this.state.productTypes}
                          columns={[
                            { Header: "Product Type", accessor: "type" },
                          ]}
                        />
                      </div>
                      <div className="box stretch">
                        <h2>Enablement Status</h2>
                        <Table
                          data={this.state.EnabledStatusList}
                          columns={[{ Header: "Status", accessor: "status" }]}
                        />
                      </div>

                      <div className="box stretch">
                        <Container maxWidth={false}>
                          <Grid container spacing={2}>
                            <Grid item xs={6}>
                              <h2>Vendors</h2>{" "}
                            </Grid>
                            <Grid item xs={6}>
                              <TextBox
                                type="text"
                                label="Vendor Filter"
                                value={
                                  this.state.nameFilter
                                    ? this.state.nameFilter
                                    : ""
                                }
                                onChange={(val) =>
                                  this.setState(
                                    {
                                      nameFilter: val.target.value,
                                    },
                                    () =>
                                      this.getVendors(
                                        0,
                                        this.state.vendorsPageSize,
                                        [this.state.nameFilter]
                                      )
                                  )
                                }
                                onKeyDown={(e) => {}}
                              />{" "}
                            </Grid>
                          </Grid>
                        </Container>
                        <TableControlled
                          columns={[
                            { Header: "Vendor Name", accessor: "name" },
                          ]}
                          data={this.state.VendorList}
                          fetchData={(pageIndex, pageSize, filters) =>
                            this.getVendors(pageIndex, pageSize, filters)
                          }
                          pageSize={this.state.vendorsPageSize}
                          pageCount={this.state.vendorsPageCount}
                          filters={[this.state.nameFilter]}
                          loading={this.state.loadingVendorsTable}
                        />
                      </div>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <div className="box stretch">
                        <h2>Lines of Business</h2>
                        <Table
                          data={this.state.LOBList}
                          columns={[
                            { Header: "LOB", accessor: "description" },
                            { Header: "ID", accessor: "lob" },
                          ]}
                        />
                      </div>
                      <div className="box stretch">
                        <Container maxWidth={false}>
                          <Grid container spacing={2}>
                            <Grid item xs={6}>
                              <h2>Platforms</h2>
                            </Grid>
                            <Grid item xs={6}>
                              <TextBox
                                type="text"
                                label="Platform Filter"
                                value={
                                  this.state.platformFilter
                                    ? this.state.platformFilter
                                    : ""
                                }
                                onChange={(val) =>
                                  this.setState(
                                    { platformFilter: val.target.value },
                                    () => {
                                      this.applyPlatformFilter();
                                    }
                                  )
                                }
                                onKeyDown={(e) => {}}
                              />{" "}
                            </Grid>
                          </Grid>
                        </Container>
                        <Table
                          data={this.state.OEMPlatformListFiltered}
                          columns={[{ Header: "Platform", accessor: "name" }]}
                        />
                      </div>
                      <div className="box stretch">
                        <Container maxWidth={false}>
                          <Grid container spacing={2}>
                            <Grid item xs={6}>
                              <h2>OEM</h2>
                            </Grid>
                            <Grid item xs={6}>
                              <TextBox
                                type="text"
                                label="OEM Filter"
                                value={
                                  this.state.oemFilter
                                    ? this.state.oemFilter
                                    : ""
                                }
                                onChange={(val) =>
                                  this.setState(
                                    { oemFilter: val.target.value },
                                    () => {
                                      this.applyOEMFilter();
                                    }
                                  )
                                }
                                onKeyDown={(e) => {}}
                              />{" "}
                            </Grid>
                          </Grid>
                        </Container>
                        <Table
                          data={this.state.OEMListFiltered}
                          columns={[{ Header: "OEM", accessor: "name" }]}
                        />
                      </div>
                    </Grid>
                  </Grid>
                </Grid>
              </Container>
            </TabPanel>
          </Tabs>
        </div>
      </div>
    );
  }
}

export default Products;
