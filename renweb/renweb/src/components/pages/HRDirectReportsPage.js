import React from "react";
import "./react-tabs.css";
import SubmitButton from "../reusableComponents/SubmitButton";
import Table from "../reusableComponents/ReactTable";
import { alertService } from "../common/alert.service";
import { Box, Grid, FormControlLabel, Checkbox } from "@material-ui/core";
import PopUp from "../reusableComponents/PopUp";
import { timeout } from "rxjs/operators";
import TableControlled from "../reusableComponents/TableControlled";
import TextBox from "../reusableComponents/TextBox";
import { DropdownList, Multiselect } from "react-widgets";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import Tooltip from "@material-ui/core/Tooltip";
import UserStore from "../../stores/UserStore";
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import TextareaAutosize from '@material-ui/core/TextareaAutosize';

class HRDirectReports extends React.Component {
    constructor(props){
        super(props);
        this._isMounted = false;
        this.state= {
          loadedDetails: false,
          largeScreen: true,

          user:{},
        }
        this.handleInputChange = this.handleInputChange.bind(this);
    }

    async componentDidMount() {
        this._isMounted = true;
        //window.addEventListener("resize", this.updateDimensions.bind(this));
        await this.getUser();
        this._isMounted && this.setState({
            loadedDetails: true,
        });
    }

    async componentWillUnmount() {
      this._isMounted = false;
      //window.removeEventListener("resize", this.updateDimensions.bind(this));
    }

    handleInputChange(event) {
        const target = event.target;
        const value = target.type === "checkbox" ? target.checked : target.value;
        const name = target.name;

        this._isMounted && this.setState(
        {
            [name]: value,
        });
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
                <div className="transparent box stretch">

                </div>
              </div>
            </div>
        )
    }
}

export default HRDirectReports