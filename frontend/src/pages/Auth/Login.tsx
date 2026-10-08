import { Header } from "../../components/mainpage/Header";
import classes from "./Login.module.css";

function Login() {
  return (
    <div>
      <Header />
      <h1 className={classes["login-title"]}>Welcome back</h1>
      <form className={classes["login-form"]}>
        <input type="email" placeholder="Email" />
        <input type="password" placeholder="Password" />
        <button type="submit">Login</button>
      </form>
    </div>
  );
}

export default Login;
