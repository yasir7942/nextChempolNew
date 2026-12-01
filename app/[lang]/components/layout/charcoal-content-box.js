import { getImageUrl } from "@/libs/helper"
import Image from "next/image"
import Link from "next/link"


const CharcoalContentBox = ({ BlockData, priority = false }) => {


  return (
    <div>


      {/* <!--card--> */}
      <div className=" overflow-hidden   block rounded-lg    shadow-secondary-1 h-full  lg:flex-1 lg:max-w-md rtl rtl:text-right " dir="">
        <div
          className="relative overflow-hidden  bg-no-repeat"
          data-twe-ripple-init
          data-twe-ripple-color="light">
          <Image
            className="w-full"

            src={getImageUrl(BlockData.image.url)}
            width={400}
            height={200}
            priority={priority}
            // the first card's image is the largest element on mobile (LCP): download it before the scripts
            fetchPriority={priority ? "high" : undefined}
            sizes="(min-width: 1024px) 448px, 100vw"
            alt={BlockData.title} />
          <Link href={`/${BlockData.url}/`} aria-label={BlockData.title} >
            <div
              className="  absolute bottom-0 left-0 right-0 top-0 h-full w-full overflow-hidden bg-[hsla(0,0%,98%,0.15)] bg-fixed opacity-0 transition duration-300 ease-in-out hover:opacity-100"></div>
          </Link>
        </div>
        <div className="p-6 text-surface bg-[#f2f2f2] text-white h-full ">
          <h3 className="mb-2 text-base font-medium text-textBlue uppercase leading-tight">{BlockData.title}</h3>
          <p className="mb-4   text-sm font-normal  text-darkGary ">

            {BlockData.description}


          </p>
          <a href={`/${BlockData.url}/`} aria-label={BlockData.title} >  <button

            type="button"
            className="text-textBlue inline-block  pb-2 pt-2.5 text-xs font-medium uppercase"
            data-twe-ripple-init
            data-twe-ripple-color="light">
            {BlockData.linkText}
          </button>
          </a>
        </div>
      </div>
      {/* <!--end card--> */}


    </div>
  )
}

export default CharcoalContentBox
