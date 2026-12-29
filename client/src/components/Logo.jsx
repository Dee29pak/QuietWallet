// import {Wallet} from "lucide-react"
import logo from "../assets/logo.png"

export default function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      {/* <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Wallet size={20}/>
      </span> */}
      <img src={logo} alt=""  className="h-7 w-7 rounded-xl object-contain"/>
      <span className="text-lg font-bold tracking-tight">QuietWallet</span>
    </div>
  )
}
