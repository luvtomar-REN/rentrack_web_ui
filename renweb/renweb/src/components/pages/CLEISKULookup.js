import React from "react";
import "./react-tabs.css";
import SubmitButton from "../reusableComponents/SubmitButton";
import Table from "../reusableComponents/ReactTable";
import { alertService } from "../common/alert.service";
import { Box, Grid, FormControlLabel, Checkbox, Button } from "@material-ui/core";
import PopUp from "../reusableComponents/PopUp";
import { timeout } from "rxjs/operators";
import Collapsible from "../reusableComponents/Collapsible";
import TableControlled from "../reusableComponents/TableControlled";
import TextBox from "../reusableComponents/TextBox";
import { DropdownList, Multiselect } from "react-widgets";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import Tooltip from "@material-ui/core/Tooltip";
import {
  createAndDownloadWorkbook,
  readFileReturnHTML,
  readFileReturnJSON,
  createATTRANWorkbookAndDownload,
  readATTFileReturnJSON,
  createPartsWorkbookAndDownload,
} from "../common/excel";
import ReactPDF from '@react-pdf/renderer';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';

class CLEISKULookup extends React.Component {
    constructor(props){
        super(props);
        this._isMounted = false;
        this.state= {
          loadedDetails: false,
          largeScreen: true,

          //single item search variables
          singleItemCLEI: "",
          singleItemPartNo: "",
          singleItemPlatform: "",
          singleItemManufacturer: "",
          PartNoToEnter: [],
          CLEIToEnter: [],

          //output variables
          outputFileName: "",
          fileTypes:["xlsx","csv","pdf"],
          selectedFileType: "",
          searchResults: [],
        }
    }

    async componentDidMount() {
        this._isMounted = true;
        this.updateDimensions();
        window.addEventListener("resize", this.updateDimensions.bind(this));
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
        },
      );
    }

    async HandleUploadCLEISheet(){
      let CLEIFromSheet = await readFileReturnJSON(
        this.state.CLEISheetToUpload,
        "Sheet1"
      )
  
      let CLEIUpdated = []
      CLEIFromSheet.forEach(row => {
        CLEIUpdated.push({
          "CLEI": row["CLEI 7"],
        })
      });
  
      this.setState({
        CLEIToEnter: CLEIUpdated,
      },() => {
        console.log(this.state.CLEIToEnter)
      })

    }

    async HandleUploadPartNoSheet(){
      let PartNoFromSheet = await readFileReturnJSON(
        this.state.PartNoSheetToUpload,
        "Sheet1"
      )
  
      let PartNoUpdated = []
      PartNoFromSheet.forEach(row => {
        PartNoUpdated.push({
          "PartNo": row["Part #"],
        })
      });
  
      this.setState({
        PartNoToEnter: PartNoUpdated,
      },() => {
        console.log(this.state.PartNoToEnter)
      })
      
    }

    async getPartInfoWithoutCLEI() {
      try {
        let res = await fetch("/getPartInfoWithoutCLEI", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            skus: (this.state.PartNoToEnter.length === 0?(this.state.singleItemPartNo!==""?[this.state.singleItemPartNo]:[]):this.state.PartNoToEnter.map(part => part["PartNo"])),
            oem: this.state.singleItemManufacturer,
            platform: this.state.singleItemPlatform,
          }),
        });
  
        let result = await res.json();
        if (result && result.success) {
          this.setState({
            searchResults: result.parts || [],
          }, () => {
            console.log(this.state.searchResults)
            createPartsWorkbookAndDownload(this.state.searchResults, (this.state.selectedFileType===""?"xlsx":this.state.selectedFileType), this.state.outputFileName)
          });
        } else if (result && result.success === false) {
          alertService.error(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async getPartInfoWithCLEI() {
      try {
        let res = await fetch("/getPartInfoWithCLEI", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            cleis: (this.state.CLEIToEnter.length === 0?(this.state.singleItemCLEI!==""?[this.state.singleItemCLEI]:[]):this.state.CLEIToEnter.map(row => row["CLEI"])),
            oem: this.state.singleItemManufacturer,
            platform: this.state.singleItemPlatform,
          }),
        });
  
        let result = await res.json();
        if (result && result.success) {
          this.setState({
            searchResults: result.parts || [],
          }, () => {
            console.log(this.state.searchResults)
            createPartsWorkbookAndDownload(this.state.searchResults, (this.state.selectedFileType===""?"xlsx":this.state.selectedFileType), this.state.outputFileName)
          });
        } else if (result && result.success === false) {
          alertService.error(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async generateFile(){
      if (this.state.CLEIToEnter.length === 0 && this.state.PartNoToEnter.length === 0 
        && this.state.singleItemPartNo === "" && this.state.singleItemCLEI === "" 
        && this.state.singleItemManufacturer === "" && this.state.singleItemPlatform === "")
      {
        alertService.error("Please use at least one of the search criteria")
      }
      else if (
        (this.state.CLEIToEnter.length > 0 && (this.state.PartNoToEnter.length > 0 
          || this.state.singleItemPartNo !== "" || this.state.singleItemCLEI !== "")) ||
        (this.state.PartNoToEnter.length > 0 && (this.state.CLEIToEnter.length > 0
          || this.state.singleItemPartNo !== "" || this.state.singleItemCLEI !== "")) ||
        (this.state.singleItemCLEI !== "" && (this.state.CLEIToEnter.length > 0
          || this.state.PartNoToEnter.length > 0 || this.state.singleItemPartNo !== "")) ||
        (this.state.singleItemPartNo !== "" && (this.state.CLEIToEnter.length > 0
          || this.state.PartNoToEnter.length > 0 || this.state.singleItemCLEI !== ""))
      ){
        alertService.error("Please use only one of the following search criteria - CLEI (Single Item Search), " +
        "Part # (Single Item Search), CLEI (Multiple Item Search), Part # (Multiple Item Search)")
      }
      else if (this.state.singleItemCLEI === "" && this.state.CLEIToEnter.length === 0){
        this.getPartInfoWithoutCLEI()
      }
      else {
        this.getPartInfoWithCLEI()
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
                      <Box flexDirection="row" display="flex" width="100%">

                        <Box flexDirection="column" display="flex" className="box" p={2} width="50%">                      
                          <h4>Single Item Search</h4>
                          <Box flexDirection="row" display="flex" p={3}>
                            <TextBox
                              type="text"
                              label="CLEI"
                              onKeyDown={(e) => {}}
                              value={this.state.singleItemCLEI}
                              onChange={(val) => {
                                this.setState({
                                  singleItemCLEI: val.target.value,
                                })
                              }}
                            />
                          </Box>
                          <Box flexDirection="row" display="flex" p={3}>
                            <TextBox
                              type="text"
                              label="Part #"
                              onKeyDown={(e) => {}}
                              value={this.state.singleItemPartNo}
                              onChange={(val) => {
                                this.setState({
                                  singleItemPartNo: val.target.value,
                                })
                              }}
                            />
                          </Box>
                          <Box flexDirection="row" display="flex" p={3}>
                            <TextBox
                              type="text"
                              label="Platform"
                              onKeyDown={(e) => {}}
                              value={this.state.singleItemPlatform}
                              onChange={(val) => {
                                this.setState({
                                  singleItemPlatform: val.target.value,
                                })
                              }}
                            />
                          </Box>
                          <Box flexDirection="row" display="flex" p={3}>
                            <TextBox
                              type="text"
                              label="Manufacturer"
                              onKeyDown={(e) => {}}
                              value={this.state.singleItemManufacturer}
                              onChange={(val) => {
                                this.setState({
                                  singleItemManufacturer: val.target.value,
                                })
                              }}
                            />
                          </Box>
                        </Box>

                        <Box flexDirection="column" className="box" display="flex" p={2} width="50%">                      
                          <h4>Multiple Item Search</h4>
                          <Box flexDirection="row" display="flex" p={3}>
                            <Box p={2}>
                              <h6>CLEI File</h6>
                            </Box>
                            <Box p={2}>
                              <div className="mb-3">
                                <input
                                  className="form-control"
                                  type="file"
                                  id="formFile"
                                  onChange={(event) =>
                                    this.setState(
                                      {
                                        CLEISheetToUpload:
                                          event.target.files[0],
                                      },
                                      () => this.HandleUploadCLEISheet()
                                    )
                                  }
                                />
                              </div>
                            </Box>
                          </Box>
                          <Box flexDirection="row" display="flex" p={3}>
                            <Box p={2}>
                              <h6>Part # File</h6>
                            </Box>
                            <Box p={2}>
                              <div className="mb-3">
                                <input
                                  className="form-control"
                                  type="file"
                                  id="formFile"
                                  onChange={(event) =>
                                    this.setState(
                                      {
                                        PartNoSheetToUpload:
                                          event.target.files[0],
                                      },
                                      () => this.HandleUploadPartNoSheet()
                                    )
                                  }
                                />
                              </div>
                            </Box>
                          </Box>
                        </Box>

                      </Box>

                      <Box flexDirection="column" display="flex" alignItems="center">

                        <Box flexDirection="column" display="flex" width="50%">

                          <Box flexDirection="row" display="flex" p={2}>
                            <TextBox
                              type="text"
                              label="Output File Name"
                              onKeyDown={(e) => {}}
                              value={this.state.outputFileName}
                              onChange={(val) => {
                                this.setState({
                                  outputFileName: val.target.value,
                                })
                              }}
                            />
                          </Box>

                          <Box flexDirection="row" display="flex" p={2}>
                            <Box p={2}>
                              <h6>File Format</h6>
                            </Box>
                            <Box p={2} width="100%">
                              <DropdownList
                                data={this.state.fileTypes}
                                value={
                                  this.state.selectedFileType
                                }
                                onChange={(val) =>
                                  this.setState({ selectedFileType: val })
                                }
                                defaultValue=""
                              />
                            </Box>
                          </Box>

                          <Box flexDirection="row" display="flex" p={2} justifyContent="center">
                            <Box p={2}>
                              {this.state.selectedFileType==="pdf"?
                              <div className="submitButton">
                                <ReactPDF.PDFDownloadLink
                                  className="btn"
                                  document={
                                    <Document>
                                      <Page size="A4" style={{
                                        flexDirection: 'row',
                                      }}>
                                        <View style={{
                                          margin: 10,
                                          padding: 10,
                                          flexGrow: 1
                                        }}>
                                          <table>
                                            <tr>
                                              <th>Part #</th>
                                              <th>CLEI</th>
                                              <th>OEM</th>
                                              <th>Platform</th>
                                            </tr>
                                            {this.state.searchResults.forEach(row => 
                                              <tr>
                                                <td>{row["sku"]?row["sku"]:""}</td>
                                                <td>{row["clei"]?row["clei"]:""}</td>
                                                <td>{row["oem"]?row["oem"]:""}</td>
                                                <td>{row["platform"]?row["platform"]:""}</td>
                                              </tr>
                                            )}
                                          </table>
                                        </View>
                                      </Page>
                                    </Document>}
                                    fileName={(this.state.outputFileName!==""?this.state.outputFileName:"CLEI / SKU Lookup Results") + " - " +
                                    (new Date()).getDate() +
                                    "-" +
                                    ((new Date()).getMonth() + 1) +
                                    "-" +
                                    (new Date()).getFullYear() +
                                    ".pdf"}
                                    >
                                      Generate PDF File
                                </ReactPDF.PDFDownloadLink>
                              </div>:
                              <SubmitButton 
                                text="Generate"
                                onClick={() => {
                                  this.generateFile()
                                }}
                              />}
                            </Box>
                            <Box p={2}>
                              <SubmitButton
                                text="Clear"
                                onClick={() => {
                                  this.setState({
                                    singleItemCLEI: "",
                                    singleItemPartNo: "",
                                    singleItemPlatform: "",
                                    singleItemManufacturer: "",
                                    outputFileName: "",
                                    PartNoToEnter: [],
                                    CLEIToEnter: [],
                                    selectedFileType: "",
                                  }, () => {
                                    console.log(this.state.PartNoToEnter)
                                    console.log(this.state.CLEIToEnter)
                                  })
                                }}/>
                            </Box>
                          </Box>

                        </Box>
                      </Box>

                    </Box>
                </div>
            </div>)
    }
}

export default CLEISKULookup