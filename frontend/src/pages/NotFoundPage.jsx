import { Link } from "react-router-dom"
export function NotFoundPage(){

    return(
        <>
            <div className="text-6xl flex flex-col justify-center items-center h-screen gap-15">
                PAGE NOT FOUND

                 <Link className="text-sm text-amber-200  block" to='/'>Click here to explore</Link>

            </div>
           
        </>
    )
}