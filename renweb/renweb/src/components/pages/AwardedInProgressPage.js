import {
    Box,
    Checkbox,
    Container,
    FormControlLabel,
    Grid,
  } from "@material-ui/core";
  import {
    Link
  } from "react-router-dom";
  import Can from "../authentication/Can";
  import React from "react";
  import { Tabs, TabList, TabPanel, Tab } from "react-tabs";
  import { DropdownList } from "react-widgets";
  import { alertService } from "../common/alert.service";
  import PopUp from "../reusableComponents/PopUp";
  import SubmitButton from "../reusableComponents/SubmitButton";
  import TableControlled from "../reusableComponents/TableControlled";
  import TextBox from "../reusableComponents/TextBox";
  import CheckCircleIcon from "@material-ui/icons/CheckCircle";
  import CancelIcon from "@material-ui/icons/Cancel";
  import Tooltip from "@material-ui/core/Tooltip";
  import UserStore from "../../stores/UserStore";
  import Snags from "./SnagPage";
  import OrderDisplay from "../reusableComponents/OrderDisplay";
  import Table from "../reusableComponents/ReactTable";
  import FloorTool from "./FloorToolPage";
  import {
    createAndDownloadWorkbook,
    readFileReturnHTML,
    readFileReturnJSON,
  } from "../common/excel";
  import { element } from "prop-types";
  import './react-tabs.css';
  import { withStyles } from "@material-ui/core/styles";
  import { red } from "@material-ui/core/colors";
  
  class AwardedInProgress extends React.Component {
    constructor(props) {
      super(props);
      this._isMounted = false; //Determines whether the state for this component has been loaded/mounted. This needs to be true in order to update state variables via this.setState()
      this.state = {
        largeScreen: true, //state variable used to determine whether the device used for viewing is a computer/tablet or a phone - this helps with layouts based on screen dimensions for different components
        activeBidsWon: [], //the list of awarded bids pulled based on current filters
        activeBidsWonPageCount: 0, //the page count of the table/list of awarded bids pulled based on current filters
        activeBidsWonPageSize: 10, //the length of the visible awarded bids list
        allCustomers: [], //state variable for list of all customers used in a dropdown list
        customerFilter: "", //the customer filter for pulling awarded bids
        userFilter: false, //the current user filter for pulling awarded bids
        user: {}, //state variable for the current user data pulled via getUser()
        loadingActiveBidsWonTable: false, //the state variable determining if the table/list of awarded bids is currently loading or not
        activeBidsColumns:[ //the columns for the table/list of awarded bids
          {
            Header: "Customer Name",
            accessor: "customer.name",
          },
          {
            Header: "Bid Name",
            accessor: "name",
          },
        ],
        showSelectedBid: false, //used to determine whether a bid has been selected and its rows should be shown or not
        selectedBidIndex: -1, //used to keep track of which bid is selected
        selectedBidAgingValue: "", //use to keep track of or update selected bid's aging value
        selectedBidID: "", //use to keep track of or use selected bid's ID

        activeBidRowColumns: [ //the columns for the table/list of the selected awarded bid's rows
        {
          Header: "SKU",
          accessor: "sku",
        },
        {
          Header: "CLEI",
          accessor: "clei7",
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
          Header: "Price",
          accessor: "price",
        },
        {
          Header: "Status",
          accessor: "statusType.name",
        },
        {
          Header: "",
          accessor: "checkbox",
        },
      ],
      selectedBidRows: [], //state variable used for the selected awarded bid's rows
      selectedBidRowsFilteredOut: [], //state variable used for the selected awarded bid's rows that get temporarily filtered out
      loadingSelectedBidRowsTable: false, //the state variable determining if the table/list of selected bid rows is currently loading or not
      greenFilter: false, //Checkbox for green colored cells
      yellowFilter: false, //Checkbox for yellow colored cells
      orangeFilter: false, //Checkbox for orange colored cells
      redFilter: false, //Checkbox for red colored cells

      ContractsList: [], //List of currently active SLAs
      selectedContractName: "", //selected contract name to add new eligible bid rows to

      showBidLostPopUp: false, //state variable used to show pop up used for lost bids
      confirmBidLostPopUp: false, //state variable used to show pop up to confirm lost selected bids
      selectedActiveBidWinningBidder: "", //state variable used for the winning bidder name of a lost bid
      selectedActiveBidWinningBidPrice: "", //state variable used for the winning bid price of a lost bid

      showSelectedRow: false, //state variable used to show pop up to view selected bid row details
      selectedBidRowSKU: "", //state variable used for the selected bid row's SKU
      selectedBidRowCLEI: "", //state variable used for the selected bid row's CLEI
      selectedBidRowJobType: "", //state variable used for the selected bid row's job type
      selectedBidRowPrice: "", //state variable used for the selected bid row's price
      selectedBidRowsChecked: [], //state variable for all the checked bid rows to be used while updating bid row statuses

      showBidWonPopUp: false, //state variable used to open the popup for confirming the end date of a new SLA
      newContractEndDate: "", //state variable used for the end date of a new SLA
      };
      
      this.handleInputChange = this.handleInputChange.bind(this);
      this.selectBidRowCheckbox = this.selectBidRowCheckbox.bind(this);
    }
  
    async componentDidMount() {//When this component mounts onto the React stack
      this._isMounted = true;
      this.updateDimensions();
      window.addEventListener("resize", this.updateDimensions.bind(this));
      await this.getActiveBidsWon(0, this.state.activeBidsWonPageSize, [this.state.customerFilter, this.state.userFilter]);
      await this.getUser();
      await this.getCustomers();
    }

    async componentWillUnmount() {//When this component dismounts from the React stack
      this._isMounted = false;
      window.removeEventListener("resize", this.updateDimensions.bind(this));
    }

    updateDimensions(){ //This method is used to keep track of the current screen dimensions
      if (window.innerWidth > 960) { //Assuming 960 is the average width of most phones, this can be updated later though
        this.setInputValue('largeScreen',true)
      } else {
        this.setInputValue('largeScreen',false)
      }
    }

    applyAwardedBidsFilters(){ //This method is used to update the awarded bids list any time the customer filter is updated or the current user wants to see bids assigned to them.
      this.getActiveBidsWon(0, this.state.activeBidsWonPageSize, [this.state.customerFilter, this.state.userFilter])
    }

    handleInputChange(event){ //This method is used to update state variables that depend on selections, e.g., checkboxes or dropdown lists
      const target = event.target;
      const value = target.type === 'checkbox' ? target.checked : target.value;
      const name = target.name;
  
      this._isMounted && this.setState(
        {
          [name]: value,
        },
        () => {
          if (name === "userFilter"){ //Whenever either filter for awarded bids is updated, this method will update the list accordingly
            this.applyAwardedBidsFilters()
          }
          if (name === "greenFilter") {
            if (value === true){
              this.getSelectedBidRowsGreen();
            } else {
              this._isMounted && this.setState({
                selectedBidRows: this.state.selectedBidRows.filter(item => item.rowColor !== "green"),
              })
            }
          }
          if (name === "yellowFilter") {
            if (value === true){
              this.getSelectedBidRowsYellow();
            } else {
              this._isMounted && this.setState({
                selectedBidRows: this.state.selectedBidRows.filter(item => item.rowColor !== "yellow"),
              })
            }
          }
          if (name === "orangeFilter") {
            if (value === true){
              this.getSelectedBidRowsOrange();
            } else {
              this._isMounted && this.setState({
                selectedBidRows: this.state.selectedBidRows.filter(item => item.rowColor !== "orange"),
              })
            }
          }
          if (name === "redFilter") {
            if (value === true){
              this.getSelectedBidRowsRed();
            } else {
              this._isMounted && this.setState({
                selectedBidRows: this.state.selectedBidRows.filter(item => item.rowColor !== "red"),
              })
            }
          }
        }
      );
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
          if (property === "customerFilter"){ //Whenever either filter for awarded bids is updated, this method will update the list accordingly
            this.applyAwardedBidsFilters()
          }
        }
      );
    }

    selectBidRowCheckbox(index){
      let allBidRows = this.state.selectedBidRows
      allBidRows[index]["checkbox"] = allBidRows[index]["checkbox"] === true ? false:true

      this.setState({
        selectedBidRows: allBidRows,
      })
    }

    //Method to pull all awarded, active bids based on the customer and current user filters. The page index and page size are used to pull a certain range and size of the awarded bid list
    async getActiveBidsWon(pageIndex, pageSize, filters){
      this._isMounted && this.setState({
        loadingActiveBidsWonTable: true,
        activeBidsWonPageSize: pageSize,
        activeBidsWon: [],
      })

      try {
        let res = await fetch("/getActiveBidsWon", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageIndex: pageIndex,
            pageSize: pageSize,
            customerFilter: filters[0].replace("'","''"),
            userFilter: filters[1]===true?(this.state.user.first_name + ' ' + this.state.user.last_name):"",
          }),
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          if (result.bids !== null){
            this._isMounted && this.setState({
              activeBidsWon: result.bids,
              activeBidsWonPageCount: Math.ceil(result.total / pageSize),
            })
          } else {
            alertService.warn("There are currently no awarded, active bids in progress.")
          }
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }

      this.setState({
        loadingActiveBidsWonTable: false,
      })
    }

    async getSelectedBidRows(){
      await this.getSelectedBidRowsGreen();
      await this.getSelectedBidRowsYellow();
      await this.getSelectedBidRowsOrange();
      await this.getSelectedBidRowsRed();
    }

    //Method to pull all rows associated with the selected awarded bid. The page index and page size are used to pull a certain range and size of the selected bid rows' list
    async getSelectedBidRowsGreen(){
      try {
        let res = await fetch("/getSelectedBidRowsGreen", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contractName: this.state.activeBidsWon[this.state.selectedBidIndex].name.replace("'","''"),
            existingContractName: this.state.selectedContractName.replace("'","''"),
          }),
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          if (result.bidRows !== null){
            let bidRows = result.bidRows

            bidRows.forEach(element => {
              element["checkbox"] = false
            });

            this._isMounted && this.setState({
              selectedBidRows: bidRows.concat(this.state.selectedBidRows.filter(item => item.rowColor !== "green")),
              greenFilter: true,
            }, () => {
              alertService.success("Successfully loaded " + bidRows.length.toString() + " rows with SKUs in the system.")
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

    //Method to pull all rows associated with the selected awarded bid. The page index and page size are used to pull a certain range and size of the selected bid rows' list
    async getSelectedBidRowsYellow(){

      try {
        let res = await fetch("/getSelectedBidRowsYellow", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contractName: this.state.activeBidsWon[this.state.selectedBidIndex].name.replace("'","''"),
          }),
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          if (result.bidRows !== null){
            let bidRows = result.bidRows

            bidRows.forEach(element => {
              element["checkbox"] = false
            });

            this._isMounted && this.setState({
              selectedBidRows: bidRows.concat(this.state.selectedBidRows.filter(item => item.rowColor !== "yellow")),
              yellowFilter: true,
            }, () => {
              alertService.success("Successfully loaded " + bidRows.length.toString() + " rows with SKUs not in the system.")
            })
          } else {
            alertService.warn("There are no rows with SKUs not in the system associated with this bid.")
          }
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    //Method to pull all rows associated with the selected awarded bid. The page index and page size are used to pull a certain range and size of the selected bid rows' list
    async getSelectedBidRowsOrange(){

      try {
        let res = await fetch("/getSelectedBidRowsOrange", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contractName: this.state.activeBidsWon[this.state.selectedBidIndex].name.replace("'","''"),
            existingContractName: this.state.selectedContractName.replace("'","''"),
          }),
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          if (result.bidRows !== null){
            let bidRows = result.bidRows

            bidRows.forEach(element => {
              element["checkbox"] = false
            });

            this._isMounted && this.setState({
              selectedBidRows: this.state.selectedBidRows.filter(item => item.rowColor !== "orange").concat(bidRows),
              orangeFilter: true,
            }, () => {
              alertService.success("Successfully loaded " + bidRows.length.toString() + " rows with SKU and Job Type already part of SLA being added to.")
            })
          } else {
            alertService.warn("There are no rows with SKU and Job Type already part of SLA being added to and that are associated with this bid.")
          }
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    //Method to pull all rows associated with the selected awarded bid. The page index and page size are used to pull a certain range and size of the selected bid rows' list
    async getSelectedBidRowsRed(){

      try {
        let res = await fetch("/getSelectedBidRowsRed", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contractName: this.state.activeBidsWon[this.state.selectedBidIndex].name.replace("'","''"),
          }),
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          if (result.bidRows !== null){
            let bidRows = result.bidRows

            bidRows.forEach(element => {
              element["checkbox"] = false
            });

            this._isMounted && this.setState({
              selectedBidRows: bidRows.concat(this.state.selectedBidRows.filter(item => item.rowColor !== "red")),
              redFilter: true,
            }, () => {
              alertService.success("Successfully loaded " + bidRows.length.toString() + " rows with SKU, Price or Job Type data missing.")
            })
          } else {
            alertService.warn("There are no rows with SKU, Price or Job Type data missing and that are associated with this bid.")
          }
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
    async getContractsWithoutPrices() {
      try {
        let res = await fetch("/getContractsWithoutPrices", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            //customerFilter: this.state.activeBidsWon[this.state.selectedBidIndex].customer.name.replace("'","''"),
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

    async saveWonBidAgingValue(){
      try {
        let res = await fetch("/saveWonBidAgingValue", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            agingValue: this.state.selectedBidAgingValue.toString(),
            bidID: this.state.selectedBidID,
          }),
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          alertService.success("Successfully updated selected bid's aging value.")
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async setBidLost(row){
      try {
        let res = await fetch("/setBidLost", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            row: row,
            winningBidder: this.state.selectedActiveBidWinningBidder.replace("'","''"),
            winningBidPrice: this.state.selectedActiveBidWinningBidPrice,
          }),
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          alertService.success("Successfully updated selected bid row to lost.")
          let rows = this.state.selectedBidRowsChecked
          if (rows.length > 0){
            let row = rows.pop()
            this.setState({
              selectedBidRowsChecked: rows,
            }, () => {
              this.setBidLost(row)
            })
          }
          else {
            alertService.success("Finished updating all selected bid rows to lost.")
            this.setState({
              selectedBidRowsChecked: this.state.selectedBidRows.filter(row => row["checkbox"] === true)
            }, () => {
              let rows = this.state.selectedBidRowsChecked
              let row = rows.pop()
              this.setState({
                selectedBidRowsChecked: rows,
              }, () => {
                this.addHistoricalLostBidIfNotExists(row)
              })
            })
          }
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    showSelectedBidRow(index){
      this.setInputValue("selectedBidRowSKU",this.state.selectedBidRows[index].sku);
      this.setInputValue("selectedBidRowCLEI",this.state.selectedBidRows[index].clei7);
      this.setInputValue("selectedBidRowJobType",this.state.selectedBidRows[index].jobType.name);
      this.setInputValue("selectedBidRowPrice",this.state.selectedBidRows[index].price);
      this.setInputValue("showSelectedRow",true);
    }

    async addRowToContract(row){
      try {
        let res = await fetch("/addRowToContract", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: row.id,
            existingContractName: this.state.selectedContractName.replace("'","''"),
          }),
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          alertService.success("Successfully added the selected bid row to the chosen existing contract.")
        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }

    async addHistoricalLostBidIfNotExists(row){
      try {
        let res = await fetch("/addHistoricalLostBidIfNotExists", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            row: row,
            bid: this.state.activeBidsWon[this.state.selectedBidIndex],
            winner: this.state.selectedActiveBidWinningBidder.replace("'","''"),
            winningPrice: this.state.selectedActiveBidWinningBidPrice,
          }),
        });
  
        let result = await res.json();
        if (result && result.success === true) {
          if (this.state.selectedBidRowsChecked.length > 0) {
            let rows = this.state.selectedBidRowsChecked
            let row = rows.pop()
            this.setState({
              selectedBidRowsChecked: rows
            }, () => {
              this.addHistoricalLostBidIfNotExists(row)
            })
          } else {
            this.setState({
              confirmBidLostPopUp: false
            }, () => {
              this.getSelectedBidRows()
              alertService.success("Successfully set selected bids as lost.")
            })
          }

        } else if (result && result.success === false) {
          console.log(result.msg);
        }
      } catch (e) {
        console.log(e);
      }
    }
    
    async submitBidAsContract() {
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
            bidID: this.state.activeBidsWon[this.state.selectedBidIndex].id,
            endDate: this.state.newContractEndDate,
          }),
        });
  
        let result = await res.json();
        if (result && result.success) {
          alertService.success("Successfully converted bid into SLA.");
          this.setState({
            showSelectedBid: false,
            selectedBidIndex: -1,
          }, () => {
            this.getActiveBidsWon(0, this.state.activeBidsWonPageSize, [this.state.customerFilter, this.state.userFilter])
          })
    
          for (let i = 0; i < this.state.selectedBidRows.filter(row => row["checkbox"] === true).length; i++){
            let element = this.state.selectedBidRows.filter(row => row["checkbox"] === true)[i]
            try {
              let res = await fetch("/submitBidAsContractRows", {
                method: "post",
                headers: {
                  Accept: "application/json",
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  priceRowID: element.id,
                }),
              });
        
              let result = await res.json();
              if (result.success === true) {
              } else if (result && result.success === false) {
                console.log(result.msg);
              }
            } catch (e) {
              console.log(e);
            }
          }
        } else if (result && result.success === false) {
          console.log(result.msg);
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
          this._isMounted && this.setState({ user: result.user});
        }
      } catch (e) {
        console.log(e);
      }
    }
  
    render() {
      const RedCheckBox = withStyles({
        root: {
          color: red[400],
          '&$checked': {
            color: red[400],
          },
        },
        checked: {},
      })((props) => <Checkbox color="primary" {...props} />);
      return (
        <div className="app">
        <div className="container2">
          <Box flexDirection="column" display="flex" width="100%" p={2} justifyContent="space-around">

            <Box p={2}><h3>Current List of Active Bids Won:</h3></Box>
            
            <Box flexDirection="column" display="flex" p={2} justifyContent="space-around">
              <h6>Filters:</h6>
              <Box display="flex" flexDirection="row" justifyContent="space-around">
                <Box flexDirection="column" display="flex" width="75%">
                  <h6>Customer Name:</h6>
                  <DropdownList
                    filter
                    data={this.state.allCustomers}
                    value={this.state.customerFilter}
                    onChange={(val) => this.setInputValue("customerFilter", val)}
                  />
                </Box>
                <FormControlLabel
                  disabled={false}
                  control={
                  <RedCheckBox
                    onChange={this.handleInputChange}
                    checked={this.state.userFilter}
                    name="userFilter"
                  />
                  }
                  label={"Bids Assigned To Me"}
                />
              </Box>


            </Box>

            <Box p={2}>
              <TableControlled //List of active bids
                columns={this.state.activeBidsColumns}
                data={this.state.activeBidsWon}
                fetchData={(pageIndex, pageSize, filters) => {
                  this.getActiveBidsWon(pageIndex, pageSize, filters)
                }}
                pageCount={this.state.activeBidsWonPageCount}
                filters={[
                  this.state.customerFilter,
                  this.state.userFilter,
                ]}
                pageSize={this.state.activeBidsWonPageSize}
                loading={this.state.loadingActiveBidsWonTable}
                getRowProps={(row) => ({
                  className: "clickable",
                  onClick: () => {
                    this.setState({
                      showSelectedBid: true,
                      selectedBidIndex: row.index,
                      selectedBidAgingValue: this.state.activeBidsWon[row.index].aging_value,
                      selectedBidID: this.state.activeBidsWon[row.index].id,
                    }, () => {
                      this.getSelectedBidRows() //Select the bid and expand the list of rows associated with it
                      this.getContractsWithoutPrices()
                    })
                  },
                })}
              />
            </Box>
            
            {this.state.showSelectedBid? //Has the user selected an awarded bid?
            <Box flexDirection="column" display="flex" width="100%">

              <Box flexDirection="row" display="flex" width="100%" justifyContent="space-around">
                <Box p={2}>
                  <h3>Selected Bid's Aging Value (in days):</h3>
                </Box>
                
                <Box p={2}>
                  <TextBox
                    required
                    type="text"
                    value={this.state.selectedBidAgingValue}
                    onChange={event => {
                      const { value } = event.target;
                      this.setInputValue("selectedBidAgingValue", value);
                    }}
                    onKeyDown={(e) => {}}
                  />
                </Box>
                
                <Box p={2}>
                  <SubmitButton
                    text="Update Aging Value"
                    onClick={() => {
                      this.saveWonBidAgingValue()
                    }}
                  />
                </Box>
              </Box>
              
              <Box p={2}>
                <h3>Selected Bid's Rows:</h3>
              </Box>

              <Box p={2} flexDirection="row" display="flex" width="100%" justifyContent="space-around">
                
                <Box p={1}>
                  <FormControlLabel
                    disabled={false}
                    control={
                    <RedCheckBox
                      required
                      onChange={this.handleInputChange}
                      checked={this.state.greenFilter}
                      name="greenFilter"
                    />
                    }
                    label={"SKUs in the system"}
                  />
                </Box>

                <Box p={1}>
                  <FormControlLabel
                    disabled={false}
                    control={
                    <RedCheckBox
                      required
                      onChange={this.handleInputChange}
                      checked={this.state.yellowFilter}
                      name="yellowFilter"
                    />
                    }
                    label={"SKUs not in the system"}
                  />
                </Box>

                <Box p={1}>
                  <FormControlLabel
                    disabled={false}
                    control={
                    <RedCheckBox
                      required
                      onChange={this.handleInputChange}
                      checked={this.state.orangeFilter}
                      name="orangeFilter"
                    />
                    }
                    label={"SKU and Job Type already part of SLA being added to"}
                  />
                </Box>

                <Box p={1}>
                  <FormControlLabel
                    disabled={false}
                    control={
                    <RedCheckBox
                      required
                      onChange={this.handleInputChange}
                      checked={this.state.redFilter}
                      name="redFilter"
                    />
                    }
                    label={"SKU, Price or Job Type data missing"}
                  />
                </Box>

              </Box>

              <Box p={2} flexDirection="row" display="flex" width="100%" justifyContent="space-around">
                
                <Box p={1} flexDirection="column" display="flex">
                  <h6>Select an existing SLA to add selected rows to:</h6>
                  <DropdownList
                    filter
                    value={this.state.selectedContractName}
                    data={this.state.ContractsList.map(item => item.name)}
                    onChange={(val) => {
                      this.setState({
                        selectedContractName: val,
                      }, () => {
                        this.getSelectedBidRows()
                      })
                    }}
                  />
                  {this.state.selectedContractName===""?<></>:
                    <SubmitButton
                      disabled={this.state.selectedBidRows.filter(row => row["checkbox"] === true).length === 0} // Disable this button if no bid rows are selected.
                      text="Add Selected Rows To Selected Contract"
                      onClick={() => {
                        this.state.selectedBidRows.filter(row => row["checkbox"] === true).forEach(row => {
                          this.addRowToContract(row)
                        })
                        setTimeout(() => {
                          this.getSelectedBidRows()
                          alertService.success("Successfully set selected bids as lost.")
                        }, 5000)
                      }}
                    />
                  }
                </Box>

                <Box p={1}>
                  <SubmitButton
                    text="Create New SLA From Selected Rows"
                    disabled={this.state.selectedBidRows.filter(row => row["checkbox"] === true).length === 0} // Disable this button if no bid rows are selected.
                    onClick={() => {
                      this.setInputValue("showBidWonPopUp", true)
                    }}
                  />
                </Box>

                <Box p={1}>
                  <SubmitButton
                    text="Lost Bid"
                    disabled={this.state.selectedBidRows.filter(row => row["checkbox"] === true).length === 0} // Disable this button if no bid rows are selected.
                    onClick={() => {
                      this.setInputValue("showBidLostPopUp",true);
                    }}
                  />
                </Box>

              </Box>

              <Box p={2}>
                <Table //List of rows for selected awarded bid
                  linkColumns={[{Header: 'SKU', path: "/products", props:{tabIndex: 1}}]}
                  columns={this.state.activeBidRowColumns}
                  data={this.state.selectedBidRows}
                  loading={this.state.loadingActiveBidsWonTable}
                  getRowProps={(row) => {
                    if (row.original["rowColor"]==="green"){
                      return({
                        className: "green",
                        onClick: () => {},
                      })
                    }if (row.original["rowColor"]==="yellow"){
                      return({
                        className: "yellow",
                        onClick: () => {},
                      })
                    }if (row.original["rowColor"]==="orange"){
                      return({
                        className: "orange",
                        onClick: () => {},
                      })
                    }if (row.original["rowColor"]==="red"){
                      return({
                        className: "red",
                        onClick: () => {},
                      })
                    }
                  }}
                  checkBoxFunction={this.selectBidRowCheckbox}
                />
              </Box>
              
            </Box>
            :<></>}
          </Box>

          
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
                <Box p={2}>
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
                </Box>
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
            openStateVariable={this.state.confirmBidLostPopUp}
            onCloseFunction={()=>{
              this.setInputValue('confirmBidLostPopUp', false)
            }}
            title="Are you sure you want to mark the selected bid rows as lost?"
            largeScreen={this.state.largeScreen}
            dialogContent={
              <>
                <Box p={2}>
                  <Tooltip disableFocusListener title="YES">
                    <CheckCircleIcon fontSize="large" onClick={() =>{
                      this.setState({
                        selectedBidRowsChecked: this.state.selectedBidRows.filter(row => row["checkbox"] === true)
                      }, () => {
                        let rows = this.state.selectedBidRowsChecked
                        let row = rows.pop()
                        this.setState({
                          selectedBidRowsChecked: rows,
                        }, () => {
                          this.setBidLost(row)
                        })
                      })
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
          
        </div>
      </div>
      );
    }
  }
  
  export default AwardedInProgress;
  