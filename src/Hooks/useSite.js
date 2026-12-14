import { useContext } from "react";
import { SiteContext } from "../Providers/SiteProvider";

const useSite = () => useContext(SiteContext);

export default useSite;
