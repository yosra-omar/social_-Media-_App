

export interface ILoginResponse {
    refresh_token:  string;
    access_token:string
}

export interface ISignupResponse  extends ILoginResponse{
    username : string
}