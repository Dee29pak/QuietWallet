import { Eye, EyeOff } from "lucide-react";
import { useState } from "react"


export default function PasswordInput(props) {

    const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input 
      {...props}
      type={visible ? "text" : "password"}
      className="field pr-11"
      />
      <button 
      type="button"
      onClick={() => setVisible((v) => !v)}
      aria-label={visible ? "Hide password" : "Show password"}
      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground transition hover:text-foreground"
      >
        {visible ? <EyeOff size={18}/> : <Eye size={18}/>}
      </button>
    </div>
  )
}
