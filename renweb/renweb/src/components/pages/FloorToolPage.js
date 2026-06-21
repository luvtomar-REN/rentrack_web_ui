import React from "react";
import "./react-tabs.css";
import SubmitButton from "../reusableComponents/SubmitButton";
import Table from "../reusableComponents/ReactTable";
import { alertService } from "../common/alert.service";
import { Box, Grid, FormControlLabel, Checkbox, FormControl } from "@material-ui/core";
import PopUp from "../reusableComponents/PopUp";
import { timeout } from "rxjs/operators";
import Collapsible from "../reusableComponents/Collapsible";
import TableControlled from "../reusableComponents/TableControlled";
import TextBox from "../reusableComponents/TextBox";
import { DropdownList, Multiselect } from "react-widgets";
import TextareaAutosize from '@material-ui/core/TextareaAutosize';
import { withStyles } from "@material-ui/core/styles";
import { red } from "@material-ui/core/colors";
import Radio from '@material-ui/core/Radio';
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import RadioGroup from '@material-ui/core/RadioGroup';
import Tooltip from "@material-ui/core/Tooltip";
import SearchResults from "../reusableComponents/SearchResults";

class FloorTool extends React.Component {
    constructor(props){
        super(props);
        this._isMounted = false;
        this.state= {
          loadedDetails: false,
          largeScreen: true,

          //router call state variables

          //Pull Fields Button state variables
          pullFieldsButtonEnabled: false,
          clearEnabled: false,
          dataSaveEnabled: false,
          ohfcButtonEnabled: false,
          discardUnitFromOHFCButtonVisible: false,
          discardUnitFromOHFCButtonEnable: false,
          dataSaveBackColor: "",
          pullFieldsButtonBackColor: "",
          pullFieldsButtonText: "",
          showEmptySearchParametersMessage: false,
          rows: [],

          //state check state variables
          wO: "",
          sku: "",
          serialNumber: "",
          roNumber: "",
          woDisabled: false,
          skuDisabled: false,
          serialNumberDisabled: false,
          roNumberDisabled: false,

          multipleResultsOpen: false,
          currentStage: "",
        }
      this.handleInputChange = this.handleInputChange.bind(this);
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

    handleInputChange(event){
      const target = event.target;
      const value = target.type === 'checkbox' ? target.checked : target.value;
      const name = target.name;
  
      this._isMounted && this.setState(
        {
          [name]: value,
        },
        () => {}
      );
    }

    setButtonEnableState(newState){
      this.setInputValue("pullFieldsButtonEnabled",newState)
      this.setInputValue("clearEnabled",newState)
    }

    stateCheckPasses(input){
      let checkPasses = true
      if (input === "Yes"){
        checkPasses = true
      } else if (input === "No") {
        checkPasses = false
      } else {
        if (this.state.wO === "" &&
        this.state.sku === "" &&
        this.state.serialNumber === "" &&
        this.state.roNumber === ""){
          this.setInputValue("showEmptySearchParametersMessage",true)
        }
      }
      return checkPasses
    }

    async lookUp(){
      if (this.state.rows.length === 1){
        this.setInputValue("wO", this.state.rows[0].workOrderName)
        this.setInputValue("sku", this.state.rows[0].sku)
        this.setInputValue("serialNumber", this.state.rows[0].sN)
        this.setInputValue("roNumber", this.state.rows[0].ref)
        this.setInputValue("woDisabled",false)
        this.setInputValue("skuDisabled",false)
        this.setInputValue("serialNumberDisabled",false)
        this.setInputValue("roNumberDisabled",false)
        this.setButtonEnableState(true)
        this.setInputValue("pullFieldsButtonText", "Pull")
      } else if (this.state.rows.length > 1){
        this.setInputValue("multipleResultsOpen",true)
      }
    }

    async lookUpQuery(){
      try {
        let res = await fetch("/lookUpQuery", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            roNum: this.state.referenceNumber,
            wo: this.state.wO,
            sku: this.state.sku,
            serialNumber: this.state.serialNumber,
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          this._isMounted && this.setState({
            rows: result.lookUpResults,
          }, () => {
            this.lookUp()
          })
        } else if (result && result.success === false) {
          console.log(result.msg)
        }
      } catch (e) {
        console.log(e);
      }
    }

    pullFieldsButtonClick(){
      this.setButtonEnableState(false)
      this.setInputValue("dataSaveEnabled",false)
      this.setInputValue("ohfcButtonEnabled",false)
      this.setInputValue("discardUnitFromOHFCButtonVisible",false)
      this.setInputValue("discardUnitFromOHFCButtonEnabled",false)
      this.setInputValue("dataSaveBackColor","systemColorsControl")
      this.setInputValue("pullFieldsButtonBackColor","gold")
      this.setInputValue("pullFieldsButtonText","Searching")
      if (this.stateCheckPasses("")===true){
        this.lookUpQuery()
      }
    }

    async getStage(){
      try {
        let res = await fetch("/getStage", {
          method: "post",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            wO: this.state.wO,
          }),
        });
  
        let result = await res.json();
        if (result.success === true) {
          this._isMounted && this.setState({
            currentStage: result.currentStage,
          }, () => {
            this.lookUp()
          })
        } else if (result && result.success === false) {
          console.log(result.msg)
        }
      } catch (e) {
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
            <div className="container2">
              <div className="transparent box stretch">
              <Box display="flex" flexDirection="column" width="100%">
                <Box alignSelf="center">
                  <h2>Repair Cycle Information</h2>
                </Box>
                <Box p={2} display="flex" flexDirection="row" overflow="auto">

                  <Box p={2} display="flex" flexDirection="column">
  
                    <Collapsible
                      closedContainerClass="box stretch"
                      closed={
                        <div className="grid2by2">
                          <h2>Pull Work Order</h2>

                          <div className="centered">
                            {" "}
                            <i className="fas fa-plus"></i>{" "}
                          </div>
                        </div>
                      }
                      containerClass="transparent box stretch"
                      open={
                          <Box p={2} display="flex" flexDirection="column">
                            <Box p={2}>
                              <TextBox
                                label="Work Order #"
                                type="text"
                                value={this.state.wO}
                                disabled={this.state.woDisabled}
                                onChange={event => {
                                  const { value } = event.target;
                                  this.setInputValue("wO", value);
                                }}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
                            
                            <Box p={2}>
                              <TextBox
                                label="SKU"
                                type="text"
                                value={this.state.sku}
                                disabled={this.state.skuDisabled}
                                onChange={event => {
                                  const { value } = event.target;
                                  this.setInputValue("sku", value)
                                }}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
                            
                            <Box p={2}>
                              <TextBox
                                label="Serial Number"
                                type="text"
                                value={this.state.serialNumber}
                                disabled={this.state.serialNumberDisabled}
                                onChange={event => {
                                  const { value } = event.target;
                                  this.setInputValue("serialNumber", value)
                                }}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
                            
                            <Box p={2}>
                              <TextBox
                                label="Reference"
                                type="text"
                                value={this.state.roNumber}
                                disabled={this.state.roNumberDisabled}
                                onChange={event => {
                                  const { value } = event.target;
                                  this.setInputValue("roNumber", value)
                                }}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
    
                            <Box p={2} display="flex" flexDirection="row" flexWrap="wrap" justifyContent="space-around">
                              <Box p={2}>  
                                <SubmitButton
                                  text="Pull"
                                  onClick={() => {
                                    this.pullFieldsButtonClick()
                                  }}
                                />
                              </Box>
                              <Box p={2}>  
                                <SubmitButton
                                  text="Clear"
                                  onClick={() => {
                                    this.setInputValue("wO","")
                                    this.setInputValue("sku","")
                                    this.setInputValue("roNumber","")
                                    this.setInputValue("serialNumber","")
                                    this.setInputValue("woDisabled",true)
                                    this.setInputValue("skuDisabled",true)
                                    this.setInputValue("roNumberDisabled",true)
                                    this.setInputValue("serialNumberDisabled",true)
                                  }}
                                />
                              </Box>
                            </Box>
                            
                            <Box p={2} display="flex" flexDirection="row" flexWrap="wrap" justifyContent="space-around">
                              <Box p={2}>
                                <TextBox
                                  disabled={true}
                                  label="Enabled"
                                  type="text"
                                  value=""
                                  onChange={event => {}}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                              <Box p={2}>
                                <TextBox
                                  disabled={true}
                                  label="Stage"
                                  type="text"
                                  value=""
                                  onChange={event => {}}
                                  onKeyDown={(e) => {}}
                                />
                              </Box>
                            </Box>
    
                          </Box>
                      }
                    />
  
                    <Collapsible
                      closedContainerClass="box stretch"
                      closed={
                        <div className="grid2by2">
                          <h2>Role & Sequence Number</h2>

                          <div className="centered">
                            {" "}
                            <i className="fas fa-plus"></i>{" "}
                          </div>
                        </div>
                      }
                      containerClass="transparent box stretch"
                      open={
                        <Box p={2} display="flex" flexDirection="column">
                          <Box p={2} display="flex" flexDirection="row" justifyContent="space-between">
                            <span>Role:</span>
                            <Box width={200}>
                              <DropdownList
                                data={[]}
                                containerClassName="dropdown-list"
                                value=""
                                onChange={(val) => {}}
                              />
                            </Box>
                          </Box>
                          <Box p={2}>
                            <TextBox
                              label="Sequence Number"
                              type="number"
                              value=""
                              onChange={event => {}}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                        </Box>
                      }
                    />
  
                    <Collapsible
                      closedContainerClass="box stretch"
                      closed={
                        <div className="grid2by2">
                          <h2>Required Parts</h2>

                          <div className="centered">
                            {" "}
                            <i className="fas fa-plus"></i>{" "}
                          </div>
                        </div>
                      }
                      containerClass="transparent box stretch"
                      open={
                        <Box p={2} display="flex" flexDirection="column" alignItems="center">

                          <Box p={2} display="flex" flexDirection="column" justifyContent="space-around">

                            <span>Worker:</span>

                            <Box width={200}>
                              <DropdownList
                                data={[]}
                                value=""
                                onChange={(val) => {}}
                              />
                            </Box>
                            
                          </Box>
  
                          <Box p={2} display="flex" flexDirection="column" justifyContent="space-around">
                            <span>Required Parts:</span>
                            <Box>
                              <TextareaAutosize
                                value=""
                                rowsMin={4}
                              />
                            </Box>
                          </Box>
  
                          <Box p={2}>
                            <SubmitButton
                              text="Need To Buy Parts"
                              onClick={() => {}}
                            />
                          </Box>
                          
                          <Box p={2}>
                            <SubmitButton
                              text="Parts Not Available"
                              onClick={() => {}}
                            />
                          </Box>
                          
                        </Box>
                      }
                    />

                  </Box>

                  <Box p={2} display="flex" flexDirection="column">
  
                    <Collapsible
                      closedContainerClass="box stretch"
                      closed={
                        <div className="grid2by2">
                          <h2>Mechanical Repair</h2>

                          <div className="centered">
                            {" "}
                            <i className="fas fa-plus"></i>{" "}
                          </div>
                        </div>
                      }
                      containerClass="transparent box stretch"
                      open={
                        <Box p={2} display="flex" flexDirection="row" alignItems="center" justifyContent="space-around">
                          <Box display="flex" flexDirection="column">
  
                            <Box p={2} display="flex" flexDirection="column" justifyContent="space-around">
                              <span>Mechanical Repair Tech:</span>
                              <Box width={200}>
                                <DropdownList
                                  data={[]}
                                  value=""
                                  onChange={(val) => {}}
                                />
                              </Box>
                            </Box>
  
                            <Box p={2}>
                              <TextBox
                                label="Component ID"
                                type="text"
                                value=""
                                onChange={event => {}}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
                          </Box>
  
                          <Box display="flex" flexDirection="column">
                            <Box p={2} display="flex" flexDirection="column" justifyContent="space-around">
                              <span>Comments:</span>
                              <Box>
                                <TextareaAutosize
                                  value=""
                                  rowsMin={4}
                                />
                              </Box>
                            </Box>
                          </Box>
                          
                          <Box p={2} display="flex" flexDirection="column">
                            <SubmitButton
                              text="Next Repair"
                            />
                          </Box>
                        </Box>
                      }
                    />
  
                    <Collapsible
                      closedContainerClass="box stretch"
                      closed={
                        <div className="grid2by2">
                          <h2>Tester</h2>

                          <div className="centered">
                            {" "}
                            <i className="fas fa-plus"></i>{" "}
                          </div>
                        </div>
                      }
                      containerClass="transparent box stretch"
                      open={
                        <Box p={2} display="flex" flexDirection="row">
  
                          <Box display="flex" flexDirection="column" p={2}>
                            <span>Tester:</span>
                            <Box width={200}>
                              <DropdownList
                                data={[]}
                                containerClassName="dropdown-list"
                                value=""
                                onChange={(val) => {}}
                              />
                            </Box>
                          </Box>
  
                          <Box display="flex" flexDirection="column" p={2}>
                            <span>Comments:</span>
                            <Box>
                              <TextareaAutosize
                                value=""
                                rowsMin={4}
                              />
                            </Box>
                          </Box>
  
                          <Box display="flex" flexDirection="column" p={2}>
                            <div className="transparent box">
                              <FormControl component="fieldset">
                                <RadioGroup column aria-label="position" name="locationFilter" defaultValue="All" onChange={this.handleInputChange}>
                                  <FormControlLabel
                                    value="Passed"
                                    control={<RedRadioButton/>}
                                    label="Passed"
                                    labelPlacement="start"
                                  />
                                  <FormControlLabel
                                    value="Failed"
                                    control={<RedRadioButton/>}
                                    label="Failed"
                                    labelPlacement="start"
                                  />
                                </RadioGroup>
                              </FormControl>
                            </div>
                          </Box>
  
                          <Box display="flex" flexDirection="column" p={2}>
                            <Box display="flex" flexDirection="column">
                              <span>Issues associated with this unit type:</span>
                              <Box width={200}>
                                <DropdownList
                                  data={[]}
                                  containerClassName="dropdown-list"
                                  value=""
                                  onChange={(val) => {}}
                                />
                              </Box>
                            </Box>
                            
                            <Box p={2}>
                              <FormControlLabel
                                disabled={false}
                                control={
                                <RedCheckBox
                                  required
                                  onChange={this.handleInputChange}
                                  checked={false}
                                  name="knownIssue"
                                />
                                }
                                label="Known Issue"
                              />
                            </Box>
                            
                          </Box>
  
                        </Box>
                      }
                    />
  
                    <Collapsible
                      closedContainerClass="box stretch"
                      closed={
                        <div className="grid2by2">
                          <h2>Debug</h2>

                          <div className="centered">
                            {" "}
                            <i className="fas fa-plus"></i>{" "}
                          </div>
                        </div>
                      }
                      containerClass="transparent box stretch"
                      open={
                        <Box p={2} display="flex" flexDirection="row" alignItems="center">
  
                          <Box p={2} display="flex" flexDirection="row">
                            <span>Debug Tech:</span>
                            <Box width={200} marginLeft={2}>
                              <DropdownList
                                data={[]}
                                containerClassName="dropdown-list"
                                value=""
                                onChange={(val) => {}}
                              />
                            </Box>
                          </Box>
  
                          <Box display="flex" flexDirection="column" p={2}>
                            <span>Issues Found:</span>
                            <Box p={2}>
                              <TextareaAutosize
                                value=""
                                rowsMin={4}
                              />
                            </Box>
                          </Box>
                          
                          <Box display="flex" flexDirection="column" p={2}>
                            <span>Comments:</span>
                            <Box p={2}>
                              <TextareaAutosize
                                value=""
                                rowsMin={4}
                              />
                            </Box>
                          </Box>
  
                          <Box p={2}>
                            <SubmitButton
                              text="Next Debug"
                              onClick={() => {}}
                            />
                          </Box>
                        </Box>
                      }
                    />
  
                    <Collapsible
                      closedContainerClass="box stretch"
                      closed={
                        <div className="grid2by2">
                          <h2>Repair</h2>

                          <div className="centered">
                            {" "}
                            <i className="fas fa-plus"></i>{" "}
                          </div>
                        </div>
                      }
                      containerClass="transparent box stretch"
                      open={
                        <Box p={2} display="flex" flexDirection="column">
                          
                          <Box p={2} display="flex" flexDirection="row">
  
                            <Box p={4} display="flex" flexDirection="row">
                              <span>Repair Tech:</span>
                              <Box width={200} marginLeft={2}>
                                <DropdownList
                                  data={[]}
                                  containerClassName="dropdown-list"
                                  value=""
                                  onChange={(val) => {}}
                                />
                              </Box>
                            </Box>
                            
                            <Box p={2}>
                              <TextBox
                                label="New Part ID"
                                type="text"
                                value=""
                                onChange={event => {}}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
                            
                            <Box p={2}>
                              <TextBox
                                label="SubUnit Part ID"
                                type="text"
                                value=""
                                onChange={event => {}}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
  
                          </Box>
  
                          <Box p={2} display="flex" flexDirection="row">
  
                            <Box p={2} display="flex" flexDirection="row">
                              <Box p={2}>
                                <span>Action: </span>
                              </Box>
                              <SubmitButton
                                text="?"
                                onClick={() => {}}
                              />
                            </Box>
  
                            <Box width={200} p={2}>
                              <DropdownList
                                data={[]}
                                value=""
                                onChange={(val) => {}}
                                disabled={true}
                              />
                            </Box>
                            
                            <Box p={2}>
                              <TextBox
                                label="New Part Rev"
                                type="text"
                                value=""
                                onChange={event => {}}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
                            
                            <Box p={2}>
                              <TextBox
                                label="SubUnit Revision State"
                                type="text"
                                value=""
                                onChange={event => {}}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
  
                          </Box>
  
                          <Box display="flex" flexDirection="column" p={2}>
                            <div className="transparent box">
                              <FormControl component="fieldset">
                                <RadioGroup row aria-label="position" name="locationFilter" defaultValue="All" onChange={this.handleInputChange}>
                                  <FormControlLabel
                                    value="Main Unit"
                                    control={<RedRadioButton/>}
                                    label="Main Unit"
                                    labelPlacement="start"
                                  />
                                  <FormControlLabel
                                    value="Sub Unit"
                                    control={<RedRadioButton/>}
                                    label="Sub Unit"
                                    labelPlacement="start"
                                  />
                                </RadioGroup>
                              </FormControl>
                            </div>
                          </Box>
  
                          <Box p={2} display="flex" flexDirection="row">
                            
                            <Box p={2}>
                              <TextBox
                                label="Component Part ID"
                                type="text"
                                value=""
                                onChange={event => {}}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
                            
                            <Box p={2}>
                              <TextBox
                                label="New Part Serial"
                                type="text"
                                value=""
                                onChange={event => {}}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
                            
                            <Box p={2}>
                              <TextBox
                                label="SubUnit Serial Number"
                                type="text"
                                value=""
                                onChange={event => {}}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
  
                          </Box>
  
                          <Box p={2} display="flex" flexDirection="row">
                            
                            <Box p={2}>
                              <TextBox
                                label="Component Position"
                                type="text"
                                value=""
                                onChange={event => {}}
                                onKeyDown={(e) => {}}
                              />
                            </Box>
  
                            <Box display="flex" flexDirection="column" p={2}>
                              <span>Comments:</span>
                              <Box p={2}>
                                <TextareaAutosize
                                  value=""
                                  rowsMin={4}
                                />
                              </Box>
                            </Box>
  
                            <Box p={2}>
                              <SubmitButton
                                text="Next Repair"
                                onClick={() => {}}
                              />
                            </Box>
                          
                          </Box>
  
                        </Box>
                      }
                    />

                  </Box>

                  <Box p={2} display="flex" flexDirection="column">
                    
                    <Collapsible
                      closedContainerClass="box stretch"
                      closed={
                        <div className="grid2by2">
                          <h2>ECO</h2>

                          <div className="centered">
                            {" "}
                            <i className="fas fa-plus"></i>{" "}
                          </div>
                        </div>
                      }
                      containerClass="transparent box stretch"
                      open={
                        <Box p={2} display="flex" flexDirection="column">
  
                          <Box p={2} display="flex" flexDirection="row" justifyContent="space-between">
                            <span>Worker:</span>
                            <Box width={200} marginLeft={2}>
                              <DropdownList
                                data={[]}
                                containerClassName="dropdown-list"
                                value=""
                                onChange={(val) => {}}
                              />
                            </Box>
                          </Box>
                            
                          <Box p={2}>
                            <TextBox
                              label="FCO/RCO Number"
                              type="text"
                              value=""
                              onChange={event => {}}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                            
                          <Box p={2}>
                            <TextBox
                              label="New Revision State"
                              type="text"
                              value=""
                              onChange={event => {}}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
  
                          <Box display="flex" flexDirection="column" p={2}>
                            <span>Comments:</span>
                            <Box p={2}>
                              <TextareaAutosize
                                value=""
                                rowsMin={4}
                              />
                            </Box>
                          </Box>
  
                          <Box p={2} display="flex" flexDirection="row" justifyContent="space-between">
  
                            <Box p={2}>
                              <FormControlLabel
                                disabled={false}
                                control={
                                <RedCheckBox
                                  required
                                  onChange={this.handleInputChange}
                                  checked={false}
                                  name="shippable"
                                />
                                }
                                label="Shippable"
                              />
                            </Box>
  
                            <Box p={2}>
                              <SubmitButton
                                text="Next ECO"
                                onClick={() => {}}
                              />
                            </Box>
  
                          </Box>
  
                        </Box>
                      }
                    />

                    <Collapsible
                      closedContainerClass="box stretch"
                      closed={
                        <div className="grid2by2">
                          <h2>Final Serial Number</h2>

                          <div className="centered">
                            {" "}
                            <i className="fas fa-plus"></i>{" "}
                          </div>
                        </div>
                      }
                      containerClass="transparent box stretch"
                      open={
                        <Box p={2} display="flex" flexDirection="column">
  
                          <Box p={2} display="flex" flexDirection="row" justifyContent="space-between">
                            <span>Worker:</span>
                            <Box width={200} marginLeft={2}>
                              <DropdownList
                                data={[]}
                                containerClassName="dropdown-list"
                                value=""
                                onChange={(val) => {}}
                              />
                            </Box>
                          </Box>
  
                          <Box display="flex" flexDirection="column" p={2}>
                            <span>Comments:</span>
                            <Box p={2}>
                              <TextareaAutosize
                                value=""
                                rowsMin={4}
                              />
                            </Box>
                          </Box>
  
                          <Box p={2}>
                            <FormControlLabel
                              disabled={false}
                              control={
                              <RedCheckBox
                                required
                                onChange={this.handleInputChange}
                                checked={false}
                                name="replacedUnit"
                              />
                              }
                              label="Replaced Unit"
                            />
                          </Box>
                            
                          <Box p={2}>
                            <TextBox
                              label="Final Serial Number"
                              type="text"
                              value=""
                              onChange={event => {}}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
                          
                        </Box>
                      }
                    />
                    
                    <Collapsible
                      closedContainerClass="box stretch"
                      closed={
                        <div className="grid2by2">
                          <h2>Repair #2</h2>

                          <div className="centered">
                            {" "}
                            <i className="fas fa-plus"></i>{" "}
                          </div>
                        </div>
                      }
                      containerClass="transparent box stretch"
                      open={
                        <Box p={2} display="flex" flexDirection="column">
  
                          <Box p={2} display="flex" flexDirection="row" justifyContent="space-between">
                            <span>Workstation: </span>
                            <Box width={200} marginLeft={2}>
                              <DropdownList
                                data={[]}
                                containerClassName="dropdown-list"
                                value=""
                                onChange={(val) => {}}
                              />
                            </Box>
                          </Box>
  
                          <Box p={2} display="flex" flexDirection="row" justifyContent="space-between">
                            <span>Repair Category: </span>
                            <Box width={200} marginLeft={2}>
                              <DropdownList
                                data={[]}
                                containerClassName="dropdown-list"
                                value=""
                                onChange={(val) => {}}
                                disabled={true}
                              />
                            </Box>
                          </Box>
  
                          <Box p={2} display="flex" flexDirection="row" justifyContent="space-between">
                            <span>Repair SubCat: </span>
                            <Box width={200} marginLeft={2}>
                              <DropdownList
                                data={[]}
                                containerClassName="dropdown-list"
                                value=""
                                onChange={(val) => {}}
                                disabled={true}
                              />
                            </Box>
                          </Box>
  
                          <Box p={2} display="flex" flexDirection="row">
  
                            <Box p={2} display="flex" flexDirection="row">
                              <Box p={2}>
                                <span>FMA code: </span>
                              </Box>
                              <SubmitButton
                                text="?"
                                onClick={() => {}}
                              />
                            </Box>
  
                            <Box width={200} p={2}>
                              <DropdownList
                                data={[]}
                                containerClassName="dropdown-list"
                                value=""
                                onChange={(val) => {}}
                                disabled={true}
                              />
                            </Box>
  
                          </Box>
                            
                          <Box p={2}>
                            <TextBox
                              label="Status Flag"
                              type="text"
                              value=""
                              onChange={event => {}}
                              onKeyDown={(e) => {}}
                            />
                          </Box>
  
                          <Box p={2} display="flex" flexDirection="row" justifyContent="space-between">
                            <span>Next Stage: </span>
                            <Box width={200} marginLeft={2}>
                              <DropdownList
                                data={[]}
                                containerClassName="dropdown-list"
                                value=""
                                onChange={(val) => {}}
                                disabled={true}
                              />
                            </Box>
                          </Box>
  
                          <Box p={2}>
                            <SubmitButton
                              text="Save"
                              onClick={() => {}}
                            />
                          </Box>
  
                        </Box>
                      }
                    />

                  </Box>

                </Box>

              </Box>
              
              <PopUp
                openStateVariable={this.state.showEmptySearchParametersMessage}
                disableDefaultPopupExit={true}
                onCloseFunction={()=>{this.setInputValue("showEmptySearchParametersMessage",false)}}
                largeScreen={this.state.largeScreen}
                title="Pull Unit Data"
                dialogContent={
                  <Box justifyContent="space-between" display="flex" flexDirection="row" flexWrap="wrap">
                    <h4>You have not supplied any search parameters. Do you want to pull ALL records and select from the list? This may take a while.</h4>
                    <Box p={2} display="flex" flexDirection="row" justifyContent="space-around">
                      <Box p={2}>
                        <Tooltip disableFocusListener title="YES">
                          <CheckCircleIcon fontSize="large" onClick={() =>{
                            if (this.stateCheckPasses("Yes") === true) {
                              this.lookUp()
                            }
                          }}/>
                        </Tooltip>
                      </Box>
                      <Box p={2}>
                        <Tooltip disableFocusListener title="NO">
                          <CancelIcon fontSize="large" onClick={() => {
                            this.setButtonEnableState(true)
                            this.setInputValue("pullFieldsButtonText", "Pull")
                          }}/>
                        </Tooltip>
                      </Box>
                    </Box>
                  </Box>
                }
              />

              
              <PopUp
                openStateVariable={this.state.multipleResultsOpen}
                onCloseFunction={()=>{this.setInputValue("multipleResultsOpen",false)}}
                title="You've pulled multiple search results. Please select one to continue:"
                dialogContent={
                  <SearchResults
                    searchResults={this.state.rows}
                  />
                }
              />

              </div>
            </div>
          </div>
        )
    }
}

export default FloorTool