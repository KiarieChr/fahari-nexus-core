import * as React from "react"

export function FahariLogo({ className, ...props }: React.SVGProps<SVGSVGElement>) {
  return (
    <svg 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg" 
      className={className}
      {...props}
    >
      <g transform="rotate(-30 50 50) translate(-10, 5)">
        <rect x="25" y="25" width="60" height="15" rx="7.5" fill="currentColor" />
        <rect x="25" y="47" width="45" height="15" rx="7.5" fill="currentColor" />
        <rect x="25" y="69" width="30" height="15" rx="7.5" fill="currentColor" />
      </g>
      <circle cx="82" cy="58" r="9" fill="#10b981" />
    </svg>
  )
}
